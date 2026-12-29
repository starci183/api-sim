# Production recovery record

Status: pending owner execution. No backup or restore has been run by scaffolding.

The production operator owns recovery of the db service's volume `api-sim-prod-app-db-data` and of the object store's volume `api-sim-prod-app-storage-data`. Provision thirty daily encrypted off-host database exports through `starci app db dump`, and thirty daily encrypted off-host snapshots of the object store. The simulation's volume `api-sim-prod-app-sim-data` holds invented data and is not backed up.

Before relying on the backup policy, restore a `starci app db dump` archive and the snapshot into isolated infrastructure. Record the off-host destination, encryption custody, artifact digests, restoration time and operator. Verify database connectivity and the API readiness endpoint. Attach the dated result here without credentials.
