/**
 * POST /api/surveys/import - add an exported survey and its floor plan
 *
 * Body: the file "Export JSON" gives (see lib/survey-transfer.ts). Saved
 * under a free name, never over an existing floor plan or survey. Returns
 * the saved survey; its floorplanImageName is the name it got.
 * 400 if the file can't be used, 413 if it is too large.
 */
import { say } from "@/lib/i18n/say";
import { NextRequest, NextResponse } from "next/server";
import { jsonError, readTextUpTo, storeErrorResponse } from "@/lib/api-helpers";
import { MAX_SURVEY_FILE_BYTES, megabytes } from "@/lib/floorplan-files";
import { importSurvey } from "@/lib/survey-transfer";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const text = await readTextUpTo(request, MAX_SURVEY_FILE_BYTES);
  if (text === null) {
    return jsonError(
      413,
      say("server.fileTooLarge", { max: megabytes(MAX_SURVEY_FILE_BYTES) }),
    );
  }
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    return jsonError(400, say("server.importNotASurvey"));
  }
  try {
    return NextResponse.json(await importSurvey(file));
  } catch (err) {
    return storeErrorResponse(err, say("server.cantImport"));
  }
}
