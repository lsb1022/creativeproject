import { Pending } from "@/components/Pending";
import { uploadAd } from "@/app/actions";
import { Dropzone } from "@/components/Dropzone";
import { Notice, PageHead, Stepper } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { AD_STEPS } from "@/lib/domain";

export default async function UploadPage({ searchParams }: PageProps<"/ad/new">) {
  await requireUser("ADVERTISER");
  const { error, campaign } = await searchParams;
  return (
    <form action={uploadAd}>
      <Pending title="파일을 읽고 있어요" />
      <PageHead title="광고 파일을 올려주세요." sub="광고 파일(JPG, PNG, WEBP)을 끌어놓으면 크기와 비율을 자동으로 읽어요" back="/ad" right={<Stepper steps={AD_STEPS} current={0} />} />
      {error && <div className="mb-6"><Notice tone="red">{String(error)}</Notice></div>}
      <Dropzone campaignId={typeof campaign === "string" ? campaign : undefined} />
    </form>
  );
}
