#!/usr/bin/env node
// The uniq-jobs command (see ../cli.js).
import { main } from "../cli.js";
process.exitCode = await main();
