export type LinkContextPayload = {
  text: string;
  href: string;
};

export type ParsePayload = {
  linkText: string;
  href: string;
  pageUrl: string;
  timestamp: number;
};

export type ParseSuccess = {
  ok: true;
  result: {
    summary?: string;
    id?: string;
  };
};

export type ParseFailure = {
  ok: false;
  error: string;
};

export type ParseResponse = ParseSuccess | ParseFailure;

export type LinkContextMessage = {
  type: 'LINK_CONTEXT';
  payload: LinkContextPayload;
};

export type ShowToastMessage = {
  type: 'SHOW_TOAST';
  message: string;
};
