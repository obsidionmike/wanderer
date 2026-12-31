export type ScoutInfo = { label: string; description: string };

/** Signature details of a connection added from EVE Scout, or null for any other connection. */
export const getScoutInfo = (customInfo?: string | null): ScoutInfo | null => {
  if (!customInfo) {
    return null;
  }

  try {
    const info = JSON.parse(customInfo);

    if (info?.source !== 'eve_scout' || !info.signature) {
      return null;
    }

    const parts = [
      `EVE Scout: Thera side ${info.signature}`,
      info.far_signature && `other side ${info.far_signature}`,
      info.wormhole_type,
    ];

    return { label: info.signature.slice(0, 3), description: parts.filter(Boolean).join(', ') };
  } catch {
    return null;
  }
};
