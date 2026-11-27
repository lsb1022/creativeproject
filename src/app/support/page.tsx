import { Card, PageHead } from "@/components/ui";

export default function SupportPage() {
  return (
    <div className="mx-auto max-w-[720px]">
      <PageHead title="고객센터" sub="신청, 허가, 설치, 정산에 대해 물어보세요." />
      <Card className="space-y-3 text-[17px] text-body">
        <p>평일 10시부터 18시까지 답해드려요.</p>
        <p className="font-bold text-ink">help@wallit.kr</p>
      </Card>
    </div>
  );
}
