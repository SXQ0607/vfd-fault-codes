import type { FaultEntry } from "../brands";
import { siemensG120 } from "./siemensG120";
import { siemensMm440 } from "./siemensMm440";
import { siemensV20 } from "./siemensV20";
import { siemensS120 } from "./siemensS120";
import { siemensV90 } from "./siemensV90";
import { abbAcs580 } from "./abbAcs580";
import { yaskawaA1000 } from "./yaskawaA1000";
import { deltaMs300 } from "./deltaMs300";
import { invtMd500 } from "./invtMd500";
import { fujiAce } from "./fujiAce";
import { mitsubishiFrA800 } from "./mitsubishiFrA800";
import { danfossFc302 } from "./danfossFc302";
import { schneiderAtv630 } from "./schneiderAtv630";
import { rockwellPowerflex } from "./rockwellPowerflex";
import { lenze8400 } from "./lenze8400";
import { lenze9400 } from "./lenze9400";

export const FAULTS: FaultEntry[] = [
  ...siemensG120,
  ...siemensMm440,
  ...siemensV20,
  ...siemensS120,
  ...siemensV90,
  ...abbAcs580,
  ...yaskawaA1000,
  ...deltaMs300,
  ...invtMd500,
  ...fujiAce,
  ...mitsubishiFrA800,
  ...danfossFc302,
  ...schneiderAtv630,
  ...rockwellPowerflex,
  ...lenze8400,
  ...lenze9400,
];

export const TOTAL_FAULTS = FAULTS.length;

export type { FaultEntry };
