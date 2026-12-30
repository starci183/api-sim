# Production prerequisite record

Status: the owner approved the deploy on 2026-12-29. Each section below holds its receipt once the step is done.

## DNS

Twenty names of the zone `starci.org` point at the shared edge of the server: `api-sim.starci.org`, `doc.api-sim.starci.org`, `api.api-sim.starci.org`, `storage.api-sim.starci.org`, and one for each simulated vendor, `sepay`, `meta`, `google`, `tiktok`, `zalo`, `telegram`, `kiotviet`, `haravan`, `sapo`, `dynamics365`, `misa`, `booking`, `agoda`, `trip`, `traveloka` and `expedia` under `api-sim.starci.org`. Receipt 2026-12-29: `starci vps domain add` made the ten DNS-only A records to the edge address of the server; all ten were seen to resolve. The tenth, `mail.api-sim.starci.org`, led to a mailbox the stack no longer runs; its record can go. Receipt 2026-12-30: the same command made the ten records from `telegram` to `traveloka`; all ten were seen to resolve. Receipt 2026-12-31: the same command made the record of `expedia.api-sim.starci.org`; it was seen to resolve.

## TLS

The shared Traefik of the server issues and renews the certificates by DNS-01 (resolver `cf`). This stack holds no certificate. Record the dated HTTPS check of the twenty names here.

## Access

Receipt 2026-12-29: `starci vps grant` made the deploy user of this unit on the server. The deploy of GitHub uses a second key of that user, forced through `starci-ssh-gate` (docker transport and the named operations, no shell). The GitHub Environment `prod-app` accepts refs `v*` only and holds `SOPS_AGE_KEY`, the one key of CI that opens the members of this unit.

To take the access of GitHub back: remove the line of `api-sim-prod-app-ci` from the `authorized_keys` of the deploy user, then seal the members to a new key.
