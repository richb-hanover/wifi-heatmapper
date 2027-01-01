/**
 * add-floorplan.ts - the browser's side of adding a floor plan: upload an
 * image, or import an exported survey. Nothing here rejects; a failure
 * comes back as a message for the user.
 */
import {
  MAX_IMAGE_BYTES,
  MAX_SURVEY_FILE_BYTES,
  megabytes,
  nameCandidates,
} from "./floorplan-files";
import { type OpenPdf, openPdf, pdfErrorMessage } from "./pdf-floorplan";
import { pageT, serverError } from "@/lib/i18n/client";

export type Failure = { error: string };

async function post(
  url: string,
  body: BodyInit,
  fallback: string,
): Promise<{ status: number; body: Record<string, unknown> } | Failure> {
  try {
    const res = await fetch(url, { method: "POST", body });
    const answer = await res.json().catch(() => ({}));
    if (res.ok || res.status === 409) {
      return { status: res.status, body: answer };
    }
    return {
      error: serverError(answer) ?? fallback,
    };
  } catch {
    return { error: pageT()("error.noAnswer") };
  }
}

/**
 * Upload an image as `name`; resolves to its saved name. A taken name is an
 * error, or with `findFreeName` (a name the user didn't choose) gets a
 * number.
 */
export async function uploadFloorplan(
  image: Blob,
  name: string,
  { findFreeName = false } = {},
): Promise<{ name: string } | Failure> {
  if (image.size > MAX_IMAGE_BYTES) {
    return {
      error: pageT()("upload.imageTooLarge", {
        max: megabytes(MAX_IMAGE_BYTES),
      }),
    };
  }
  for (const candidate of nameCandidates(name)) {
    const formData = new FormData();
    formData.append("file", image, candidate);
    const answer = await post(
      "/api/media",
      formData,
      pageT()("upload.notSaved"),
    );
    if ("error" in answer) return answer;
    if (answer.status !== 409) return { name: String(answer.body.name) };
    if (!findFreeName) return { error: serverError(answer.body) ?? "" };
  }
  return { error: pageT()("upload.namesTaken", { name }) };
}

/** Import an exported survey; resolves to the floor plan's name. */
export async function importSurveyFile(
  file: File,
): Promise<{ name: string; points: number } | Failure> {
  if (file.size > MAX_SURVEY_FILE_BYTES) {
    return {
      error: pageT()("upload.fileTooLarge", {
        max: megabytes(MAX_SURVEY_FILE_BYTES),
      }),
    };
  }
  const answer = await post(
    "/api/surveys/import",
    file,
    pageT()("upload.surveyNotSaved"),
  );
  if ("error" in answer) return answer;
  if (answer.status === 409) return { error: serverError(answer.body) ?? "" };
  return {
    name: String(answer.body.floorplanImageName),
    points: (answer.body.surveyPoints as unknown[]).length,
  };
}

/** openPdf(), with a failure as a message. */
export async function tryOpenPdf(file: File): Promise<OpenPdf | Failure> {
  try {
    return await openPdf(file);
  } catch (err) {
    return { error: pdfErrorMessage(err, pageT()) };
  }
}

/** Draw a page of an open PDF and upload it; closes the PDF. */
export async function uploadPdfPage(
  pdf: OpenPdf,
  page: number,
  name: string,
): Promise<{ name: string } | Failure> {
  try {
    const image = await pdf.render(page);
    return await uploadFloorplan(image, name, { findFreeName: true });
  } catch (err) {
    return { error: pdfErrorMessage(err, pageT()) };
  } finally {
    pdf.close();
  }
}
