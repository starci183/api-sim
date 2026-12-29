# Production prerequisite record

Status: pending owner execution. This record states intended configuration and contains no completed operational receipt.

## DNS

Ten names of the zone `starci.org` point at the shared edge of the server: `api-sim.starci.org`, `doc.api-sim.starci.org`, `api.api-sim.starci.org`, `storage.api-sim.starci.org`, `mail.api-sim.starci.org`, and one for each simulated vendor, `sepay`, `meta`, `google`, `tiktok` and `zalo` under `api-sim.starci.org`. Record the dated receipt here once they resolve.

## TLS

The shared Traefik of the server issues and renews the certificates by DNS-01 (resolver `cf`). This stack holds no certificate. Record the dated HTTPS check of the ten names here.
