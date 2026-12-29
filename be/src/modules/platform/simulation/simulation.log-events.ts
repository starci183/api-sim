/** Log events of the simulation capability. */
export enum SimulationLogEvent {
    /** A port is bound beyond this machine. */
    ListenOpen = "platform.simulation.listen.open_to_the_network",
    /** A vendor port is bound. */
    VendorListening = "platform.simulation.vendor.listening",
    /** A handler of a vendor threw. */
    HandlerFailed = "platform.simulation.vendor.handler_failed",
    /** A webhook could not be serialised or signed, or its follow-up work threw. */
    WebhookFailed = "platform.simulation.webhook.failed",
    /** Work queued with `after` threw. */
    ScheduledFailed = "platform.simulation.clock.work_failed",
    /** The saved state is unreadable; the seed is used. */
    StateCorrupted = "platform.simulation.state.corrupted",
    /** The state could not be written. */
    StateUnsaved = "platform.simulation.state.unsaved",
}
