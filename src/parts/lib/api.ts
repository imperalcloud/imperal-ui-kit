/** The types the pieces share with the host's gateway client. */
export interface BellNotification {
  message: string;
  timestamp: string;
  extension_id: string;
  channel: string;
  chips: Array<{ label: string; kind: string; value?: number }>;
  status?: string;
  // the gateway's record fields (GET /v1/me/notifications); optional, an older host leaves them out
  /** the record's place in the person's feed: the next page is asked with before = the last seq */
  seq?: number;
  id?: string;
  /** sign_in_request | device_key | decision | automation | billing | share | app (other words: a plain notice) */
  kind?: string;
  title?: string;
  body?: string;
  /** what a tap opens */
  target?: BellTarget;
  seen?: boolean;
}

/** where a bell record leads: an app, a link, a shared item or an automation rule */
export interface BellTarget {
  app_id?: string;
  url?: string;
  share?: object;
  rule_id?: number;
}
