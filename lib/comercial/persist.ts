import fs from "node:fs";
import path from "node:path";

import type { ExclusivityAcceptanceRecord } from "@/lib/anti-disintermediation/exclusivity-terms";
import { mergeFeedMaterials, type FeedMaterial } from "@/lib/comercial/materials";
import type { ComercialMessage, ComercialProposal, ComercialSubscription } from "@/lib/comercial/types";

export type PersistedComercialState = {
  proposals: ComercialProposal[];
  messages: ComercialMessage[];
  exclusivityLog: ExclusivityAcceptanceRecord[];
  subscriptions: ComercialSubscription[];
  materials: FeedMaterial[];
};

const DATA_FILE = path.join(process.cwd(), "data", "comercial-state.json");
const DATA_TMP = path.join(process.cwd(), "data", "comercial-state.json.tmp");

function overrideFile(): string | undefined {
  const value = process.env.COMERCIAL_STATE_FILE?.trim();
  return value || undefined;
}

export function emptyPersistedState(): PersistedComercialState {
  return {
    proposals: [],
    messages: [],
    exclusivityLog: [],
    subscriptions: [],
    materials: mergeFeedMaterials(undefined),
  };
}

export function readPersistedState(): PersistedComercialState {
  const override = overrideFile();
  try {
    const raw = override
      ? fs.readFileSync(/*turbopackIgnore: true*/ override, "utf8")
      : fs.readFileSync(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<PersistedComercialState>;
    return {
      proposals: Array.isArray(parsed.proposals) ? parsed.proposals : [],
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      exclusivityLog: Array.isArray(parsed.exclusivityLog) ? parsed.exclusivityLog : [],
      subscriptions: Array.isArray(parsed.subscriptions) ? parsed.subscriptions : [],
      materials: mergeFeedMaterials(Array.isArray(parsed.materials) ? parsed.materials : undefined),
    };
  } catch {
    return emptyPersistedState();
  }
}

export function writePersistedState(state: PersistedComercialState): void {
  const payload = JSON.stringify(state);
  const override = overrideFile();
  if (override) {
    fs.mkdirSync(path.dirname(/*turbopackIgnore: true*/ override), { recursive: true });
    const tmp = `${override}.${process.pid}.tmp`;
    fs.writeFileSync(/*turbopackIgnore: true*/ tmp, payload);
    fs.renameSync(/*turbopackIgnore: true*/ tmp, /*turbopackIgnore: true*/ override);
    return;
  }
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_TMP, payload);
  fs.renameSync(DATA_TMP, DATA_FILE);
}
