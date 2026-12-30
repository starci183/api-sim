/** The shared types of the web app. */
export type { DeskShape } from "./desk-shape"
export type {
    SimulationMode,
    SimulationErrorKind,
    SimulationRetrySpeed,
    SimulationHeaders,
    SimulationSettingField,
    SimulationDelivery,
    SimulationLogKind,
    SimulationLogEntry,
    SimulationLogPage,
    SimulationLogQuery,
    SimulationVendorSummary,
    SimulationVendorView,
    SimulationAppChange,
    SimulationModeChange,
    SimulationProfile,
    SimulationProfileDraft,
    SimulationClock,
    SimulationClockMove,
    SimulationProblem,
} from "./simulation"
export type { DataSlot, SlotLabels } from "./slot"
export type { EntryCardView, EntryGoogleView, EntryProblemView, SignInOptions } from "./entry"
export type {
    SchemaField,
    ActionFieldKind,
    ActionOption,
    ActionProblem,
    ActionValue,
    ActionValues,
    SimulationAction,
    SimulationActionBody,
    SimulationActionOutcome,
} from "./action"
export type {
    ReceivedData,
    ReceivedSlot,
    VendorHeader,
    WebhookFailureView,
    WebhookResult,
    WebhookRow,
    WebhookTry,
    WebhookView,
    WorkbenchChoice,
    WorkbenchField,
    WorkbenchFieldLook,
    WorkbenchForm,
    WorkbenchOutcome,
    WorkbenchPerson,
} from "./workbench"
export type {
    ConsentAccount,
    ConsentAnswer,
    ConsentChoice,
    ConsentPage,
    ConsentRequest,
    ConsentState,
    ConsentVendorId,
} from "./consent"
export type {
    CastPerson,
    NamedCall,
    PreviewDesk,
    PreviewFilling,
    PreviewScreenId,
    PreviewScreens,
    QuickAct,
    TrafficRow,
    VendorAccount,
} from "./preview"
export type { OverviewAttention, OverviewLatest, OverviewRow, OverviewStep } from "./overview"
export type { LogBlock, LogDetailView, LogFold, LogResult, LogRowView } from "./log"
export type {
    CreatedMcpKey,
    McpCopiedView,
    McpDialogView,
    McpFirstRunView,
    McpHeadView,
    McpKey,
    McpKeyPage,
    McpKeyRevoked,
    McpKeyRow,
    McpKeysView,
    McpKeysWords,
    McpLeaveView,
    McpPromptsView,
    McpRevealWords,
    McpRevokeView,
    McpSetupFields,
    McpSetupView,
    McpToolsView,
} from "./mcp"
export type { PhoneScreen, SidedMessage } from "./phone"
export type {
    SetupEditorKind,
    SetupEditorView,
    SetupEditorWords,
    SetupGroup,
    SetupRow,
    Shop,
    ShopAccount,
    ShopBankAccountChange,
    ShopChange,
    ShopChoice,
    ShopMenuWords,
    WorldProblem,
    WorldReport,
} from "./shop"
export type {
    MetaChatApp,
    MetaPhoneConversation,
    MetaPhonePost,
    PhoneChatMessage,
    PhoneChatTalk,
    PhoneFaceView,
    PhoneComment,
    PhoneCountedPost,
    PhonePerson,
    PhonePost,
    PhoneReply,
} from "./meta-phone"
export type { SimulationPush, SimulationPushType } from "./activity"
export type { DeskData, DeskJob, DeskKind, DeskReader, DeskRow, DeskWords } from "./desk"
export type {
    BookingProperty,
    BookingRawMessage,
    BookingRawReservation,
    BookingStateData,
    BookingStateMessage,
    BookingStateReservation,
    BookingStateReview,
    BookingStateStatus,
} from "./desk-booking"
export type { DynamicsStateData, DynamicsStateRow } from "./desk-dynamics365"
export type {
    DeskFailure,
    DeskPlace,
    DeskSkin,
    DeskSkinActions,
    DeskSkinProps,
    DeskSkinScreen,
    DeskSkinView,
} from "./desk-skin"
export type {
    AgodaBookingsProps,
    AgodaRowsProps,
    AgodaStateBooking,
    AgodaStateData,
    AgodaStateThread,
    AgodaView,
    AgodaViewBar,
    AgodaViewBooking,
    AgodaViewHome,
    AgodaViewPair,
    AgodaViewRecord,
    AgodaViewThread,
    AgodaViewThreadRow,
} from "./desk-agoda"
