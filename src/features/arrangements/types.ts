export type ArrangementStatus = "pending" | "scheduled" | "done" | "snoozed";

export type ArrangementSourceType =
  | "quickNote"
  | "sendToSelf"
  | "privateChat"
  | "groupChat"
  | "manual";

export type ArrangementSourceRef = {
  type: ArrangementSourceType;
  text: string;
  createdAt: number;
  conversationLabel?: string;
  messageId?: string;
  conversationId?: string;
};

export type ArrangementItem = {
  id: string;
  title: string;
  timeText: string;
  status: ArrangementStatus;
  sourceRefs: ArrangementSourceRef[];
  createdAt: number;
  updatedAt: number;
  dueAt?: number;
  mergeCandidateId?: string;
};

export type ArrangementAction =
  | "confirm"
  | "complete"
  | "restore"
  | "snooze";

export type ArrangementGroups = {
  today: ArrangementItem[];
  upcoming: ArrangementItem[];
  pending: ArrangementItem[];
  snoozed: ArrangementItem[];
  done: ArrangementItem[];
};

export type ArrangementModuleGroups = {
  recent: ArrangementItem[];
  pending: ArrangementItem[];
  snoozed: ArrangementItem[];
  done: ArrangementItem[];
};

export type ArrangementEditInput = {
  title: string;
  timeText: string;
  dueAt: number;
  sourceLabel: string;
  sourceText: string;
};

export type ArrangementBarStatus =
  | "empty"
  | "detecting"
  | "absorbing"
  | "active"
  | "multiple";

export type ArrangementBarState = {
  status: ArrangementBarStatus;
  displayText: string;
  activeArrangementId?: string;
};

export type AISettings = {
  apiKey: string;
  baseUrl: string;
  model: string;
};

export type ArrangementDetectionSource = {
  type: ArrangementSourceType;
  text: string;
  conversationLabel?: string;
  messageId?: string;
  conversationId?: string;
};

export type ArrangementModelResponse =
  | {
      reply: string;
      arrangement: {
        hasArrangement: false;
        action?: "ignore";
      };
    }
  | {
      reply: string;
      arrangement: {
        hasArrangement: true;
        action?: "create" | "merge" | "complete";
        title: string;
        timeText: string;
        status: "pending" | "scheduled" | "done";
        sourceText: string;
        mergeCandidateId?: string;
      };
    };
