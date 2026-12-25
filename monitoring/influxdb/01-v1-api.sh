#!/bin/bash
# Runs once, on InfluxDB 2's first start (after its own setup).
# k6's built-in "--out influxdb" speaks the InfluxDB 1 API, so this maps the 1.x database name
# to the bucket and adds a 1.x login for k6 and Grafana.
set -e
influx v1 dbrp create \
  --bucket-id "${DOCKER_INFLUXDB_INIT_BUCKET_ID}" \
  --db "${V1_DB_NAME}" --rp "${V1_RP_NAME}" --default \
  --org "${DOCKER_INFLUXDB_INIT_ORG}"
influx v1 auth create \
  --username "${V1_AUTH_USERNAME}" --password "${V1_AUTH_PASSWORD}" \
  --read-bucket "${DOCKER_INFLUXDB_INIT_BUCKET_ID}" --write-bucket "${DOCKER_INFLUXDB_INIT_BUCKET_ID}" \
  --org "${DOCKER_INFLUXDB_INIT_ORG}"
