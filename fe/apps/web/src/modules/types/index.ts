/** The shared types of the web app. */
export type { PreviewPane } from "./preview-pane"
export type { DeskShape } from "./desk-shape"
export type {
    RegisteredHook,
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
    VendorAccountField,
    SimulationVendorSummary,
    SimulationVendorView,
    SimulationAppChange,
    SimulationModeChange,
    SimulationProfile,
    SimulationProfileDraft,
    SimulationViewer,
    SimulationClock,
    SimulationClockMove,
    SimulationProblem,
} from "./simulation"
export type { DataSlot, SlotLabels } from "./slot"
export type { EntryGoogleView, EntryProblemView, EntryTaskView, EntryWayView, SignInOptions } from "./entry"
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
    VendorHeader,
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
    BankAct,
    BankActions,
    BankBarItem,
    BankChoice,
    BankDay,
    BankEntry,
    BankFormPart,
    BankId,
    BankLine,
    BankListedPayee,
    BankLogoData,
    BankOwnWords,
    BankPayee,
    BankPhoneView,
    BankSection,
    BankSent,
    BankSheetKind,
    BankStep,
    BankTab,
    BankTheme,
    BankView,
    BankWords,
} from "./bank"
export type {
    CastPerson,
    NamedCall,
    PreviewDesk,
    PreviewFilling,
    PreviewScreenId,
    PreviewScreens,
    QuickAct,
    TrafficRow,
    VendorPreviewView,
    TrafficFailure,
    TrafficChosen,
    VendorCalls,
    VendorAccount,
} from "./preview"
export type {
    OverviewAttention,
    OverviewBroken,
    OverviewMode,
    OverviewRetrying,
    OverviewRow,
    OverviewStep,
} from "./overview"
export type {
    LogAdvice,
    LogBlock,
    LogDetailView,
    LogJobs,
    LogJobView,
    LogOpenJob,
    LogPart,
    LogResult,
    LogTryView,
} from "./log"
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
export type { BankLineName } from "./bank-glyph"
export type { GlyphDrawing, PhoneScreen, SidedMessage } from "./phone"
export type {
    SetupEditorView,
    SetupEditorWords,
    SetupGroup,
    SetupPictureFault,
    SetupRow,
    SetupDraft,
    SetupDrafts,
    SetupTab,
    WebhookState,
    Shop,
    ShopBankAccount,
    ShopBankAccountChange,
    ShopChange,
    ShopChoice,
    ShopMenuWords,
    ShopPlaceAccount,
    ShopPlaceChange,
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
export type {
    TelegramAttachment,
    TelegramBoard,
    TelegramBubbleView,
    TelegramBubbleWords,
    TelegramDoing,
    TelegramKey,
    TelegramMark,
    TelegramNotice,
    TelegramPicture,
    TelegramPiece,
    TelegramQuote,
    TelegramTalk,
} from "./telegram-phone"
export type { SimulationPush, SimulationPushType } from "./activity"
export type {
    DemoStory,
    StoryGroup,
    StoryOutcome,
    StoryReason,
    StoryRow,
    StoryRun,
    StoryRunView,
    StoryScene,
    StorySpeed,
    StoryStepView,
    StoryText,
    StoryTransfer,
} from "./story"
export type {
    ZaloDetails,
    ZaloDetailsPage,
    ZaloMessageKind,
    ZaloMessageWords,
    ZaloTalkButton,
    ZaloTalkMessage,
    ZaloTrayItem,
    ZaloTrayView,
} from "./zalo-phone"
export type { DeskData, DeskJob, DeskKind, DeskReader, DeskRow, DeskWords, MisaDeskState } from "./desk"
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
export type { DynamicsStateData, DynamicsTable, DynamicsStateRow } from "./desk-dynamics365"
export type { TravelokaBookingView, TravelokaDeskData, TravelokaDeskRoom, TravelokaHotelState } from "./desk-traveloka"
export type { TripBookingView, TripChatView, TripDeskData, TripHotelState } from "./desk-trip"
export type { MisaEntryRecord, MisaLine, MisaRequestRecord, MisaStateData } from "./desk-misa"
export type {
    DeskFailure,
    DeskPlace,
    DeskSkin,
    DeskSkinActions,
    DeskSkinProps,
    DeskSkinScreen,
    DeskSkinView,
} from "./desk-skin"
export type { HaravanStateData, HaravanStateOrder } from "./desk-haravan"
export type { SapoStateCustomer, SapoStateData, SapoStateOrder, SapoStateProduct } from "./desk-sapo"
export type { SapoSpan, SapoPoint, SapoFigures } from "./sapo-home"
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
export type {
    ExpediaDeskData,
    ExpediaReservationView,
    ExpediaReviewView,
    ExpediaStateData,
    ExpediaStateReservation,
    ExpediaStateReview,
    ExpediaTab,
    ExpediaThreadView,
} from "./desk-expedia"
export type {
    KiotVietDayBar,
    KiotVietDocumentData,
    KiotVietStateData,
    KiotVietTag,
    KiotVietWords,
    KiotVietStore,
} from "./desk-kiotviet"
export type {
    KiotVietCart,
    KiotVietListingProps,
    KiotVietRecordingProps,
    KiotVietSaleMode,
    KiotVietSaleStep,
    KiotVietStepProps,
} from "./desk-kiotviet-screens"
export type { CodeColours, CodeText } from "./code"
