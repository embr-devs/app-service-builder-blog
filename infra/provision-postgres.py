"""Provision only the approved staging database; credentials never leave memory/stdin."""
import ipaddress
import json
import secrets
import subprocess
import sys
import tempfile
import time
import urllib.parse
from email.parser import Parser
from pathlib import Path

SUB = "3e993fae-f7aa-4df2-8712-5fd25b5ea26c"
GROUP = "rg-azure-app-service-builder-blog"
SERVER = "asb-blog-pg-3e993fae"
ARM = "https://management.azure.com"
STAGE = "https://brazilus.management.azure.com"
PG_API = "2024-08-01"
APP_API = "2026-09-01-preview"
BASE = f"/subscriptions/{SUB}/resourceGroups/{GROUP}/providers/Microsoft.DBforPostgreSQL/flexibleServers/{SERVER}"
APP = f"{STAGE}/subscriptions/{SUB}/resourceGroups/{GROUP}/providers/Microsoft.Web/builderApps/app-service-builder-blog?api-version={APP_API}"
TOKEN = subprocess.check_output([
    "az", "account", "get-access-token", "--subscription", SUB,
    "--resource", ARM + "/", "--query", "accessToken", "-o", "tsv",
], text=True).strip()
if not TOKEN:
    raise RuntimeError("Missing Azure access token.")


def request(method, url, body=None, headers=None, allowed=(200, 201, 202, 204)):
    parsed = urllib.parse.urlsplit(url)
    if f"{parsed.scheme}://{parsed.netloc}" not in (ARM, STAGE):
        raise RuntimeError("Refusing an untrusted ARM URL.")
    config = f"url = {json.dumps(url)}\nrequest = {json.dumps(method)}\n"
    values = {"Authorization": f"Bearer {TOKEN}", "Accept": "application/json", **(headers or {})}
    if body is not None:
        values["Content-Type"] = "application/json"
        config += f"data = {json.dumps(json.dumps(body))}\n"
    for key, value in values.items():
        config += f"header = {json.dumps(f'{key}: {value}')}\n"
    with tempfile.NamedTemporaryFile(mode="r+") as header_file:
        result = subprocess.run([
            "curl", "--silent", "--show-error", "--max-time", "120",
            "--dump-header", header_file.name, "--write-out", "\n%{http_code}",
            "--config", "-",
        ], input=config, text=True, capture_output=True, check=True)
        text, code = result.stdout.rsplit("\n", 1)
        header_file.seek(0)
        block = header_file.read().strip().split("\n\n")[-1]
        response_headers = Parser().parsestr(block.split("\n", 1)[1])
    payload = json.loads(text) if text else {}
    if int(code) not in allowed:
        raise RuntimeError(f"{method} {parsed.path}: HTTP {code}, code {payload.get('error', {}).get('code')}")
    return int(code), response_headers, payload


def url(suffix=""):
    return f"{ARM}{BASE}{suffix}?api-version={PG_API}"


def poll(resource, timeout=1200):
    deadline = time.monotonic() + timeout
    previous = None
    while time.monotonic() < deadline:
        code, headers, result = request("GET", resource, allowed=(200, 404))
        if code == 404:
            time.sleep(15)
            continue
        state = result.get("properties", {}).get("state") or result.get("properties", {}).get("provisioningState")
        if state != previous:
            print(f"PostgreSQL state: {state}", flush=True)
            previous = state
        if state in ("Ready", "Succeeded"):
            return result
        if state in ("Failed", "Disabled", "Dropping"):
            raise RuntimeError(f"PostgreSQL entered {state}.")
        time.sleep(15)
    raise RuntimeError("PostgreSQL provisioning timed out; reconcile before retrying.")


def follow(code, headers):
    if code != 202:
        return
    operation = headers.get("Azure-AsyncOperation")
    if not operation:
        return
    deadline = time.monotonic() + 1200
    while time.monotonic() < deadline:
        time.sleep(int(headers.get("Retry-After", "15")))
        code, headers, result = request("GET", operation)
        state = result.get("status", "").lower()
        if state == "succeeded":
            return
        if state in ("failed", "canceled", "cancelled"):
            raise RuntimeError(f"PostgreSQL operation {state}; code {result.get('error', {}).get('code')}")
    raise RuntimeError("PostgreSQL operation timed out; reconcile before retrying.")


resume = sys.argv[1:] == ["--resume-unconfigured"]
if sys.argv[1:] and not resume:
    raise RuntimeError("Unknown provisioning mode.")
code, headers, existing = request("GET", url(), allowed=(200, 404))
if code != 404 and not resume:
    raise RuntimeError("Target server already exists; refusing to reset credentials or replace it.")
admin_password = secrets.token_urlsafe(42) + "Aa7!"
app_password = secrets.token_urlsafe(42) + "Bb8!"
if resume:
    if code != 200 or existing.get("id", "").lower() != BASE.lower():
        raise RuntimeError("Cannot resume an unknown server.")
    if existing.get("tags", {}).get("purpose") != "app-service-builder-blog":
        raise RuntimeError("Resume target is not the approved blog server.")
    code, headers, current_app = request("GET", APP)
    if any(item["name"].startswith("PG") for item in current_app["properties"].get("versionConfiguration", {}).get("variables", [])):
        raise RuntimeError("Database credentials are already configured; refusing to rotate them.")
    poll(url())
    code, headers, result = request("PATCH", url(), {"properties": {"administratorLoginPassword": admin_password}})
    follow(code, headers)
else:
    code, headers, result = request("PUT", url(), {
    "location": "westus2",
    "tags": {"purpose": "app-service-builder-blog", "environment": "staging"},
    "sku": {"name": "Standard_B1ms", "tier": "Burstable"},
    "properties": {
        "version": "16",
        "administratorLogin": "blog_admin",
        "administratorLoginPassword": admin_password,
        "authConfig": {"passwordAuth": "Enabled", "activeDirectoryAuth": "Disabled"},
        "storage": {"storageSizeGB": 32, "autoGrow": "Disabled"},
        "backup": {"backupRetentionDays": 7, "geoRedundantBackup": "Disabled"},
        "highAvailability": {"mode": "Disabled"},
        "network": {"publicNetworkAccess": "Enabled"},
    },
    }, {"If-None-Match": "*"})
    follow(code, headers)
server = poll(url())
host = server["properties"]["fullyQualifiedDomainName"]
if host != f"{SERVER}.postgres.database.azure.com":
    raise RuntimeError("Unexpected database hostname.")
request("PUT", url("/databases/blog"), {"properties": {"charset": "UTF8", "collation": "en_US.utf8"}})
request("PUT", url("/firewallRules/StagingAzureServices"), {
    "properties": {"startIpAddress": "0.0.0.0", "endIpAddress": "0.0.0.0"},
})
current_ip = subprocess.check_output([
    "curl", "--silent", "--show-error", "--fail", "--max-time", "20", "https://api.ipify.org",
], text=True).strip()
ipaddress.IPv4Address(current_ip)
request("PUT", url("/firewallRules/TemporarySchemaSetup"), {
    "properties": {"startIpAddress": current_ip, "endIpAddress": current_ip},
})
try:
    result = subprocess.run(["node", "api/setup.mjs"], input=json.dumps({
        "host": host, "adminPassword": admin_password, "appPassword": app_password,
    }), text=True, capture_output=True)
    if result.returncode != 0:
        print(result.stderr.strip(), flush=True)
        raise RuntimeError("Schema setup failed. Reset admin via Azure to reconcile; do not reprovision blindly.")
    print(result.stdout.strip(), flush=True)
    code, headers, app = request("GET", APP)
    prior = app["properties"].get("versionConfiguration", {}).get("variables", [])
    if any(item["name"].startswith("PG") for item in prior):
        raise RuntimeError("Existing database variables require explicit reconciliation.")
    variables = [{"name": item["name"]} for item in prior]
    variables.extend({"name": key, "value": value} for key, value in {
        "PGHOST": host, "PGDATABASE": "blog", "PGUSER": "blog_counter", "PGPASSWORD": app_password,
    }.items())
    request("PATCH", APP, {"properties": {"versionConfiguration": {"variables": variables}}})
    print("Database ready; restricted credentials stored in Builder variables without printing values.", flush=True)
finally:
    request("DELETE", url("/firewallRules/TemporarySchemaSetup"))
    code, headers, removed = request("GET", url("/firewallRules/TemporarySchemaSetup"), allowed=(200, 404))
    if code != 404:
        raise RuntimeError("Temporary setup firewall rule removal not confirmed.")
    print("Temporary schema-setup firewall rule removed.", flush=True)
receipt = {
    "serverId": server["id"], "host": host, "location": "westus2",
    "sku": "Standard_B1ms", "database": "blog", "runtimeRole": "blog_counter",
    "firewall": "Azure-services only", "temporaryRuleRemoved": True,
    "adminCredential": "Not persisted; reset through Azure for future administrative access.",
}
print(json.dumps(receipt, indent=2), flush=True)
