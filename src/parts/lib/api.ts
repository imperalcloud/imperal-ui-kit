/** The types the pieces share with the host's gateway client. */
export interface BellNotification {
  message: string;
  timestamp: string;
  extension_id: string;
  channel: string;
  chips: Array<{ label: string; kind: string; value?: number }>;
  status?: string;
}
