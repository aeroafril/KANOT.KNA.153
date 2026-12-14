import BukuData from "@/components/BukuData";
import { REPORTORIUM } from "@/lib/buku-config";

export default function SuratDisahkan() {
  return <BukuData config={REPORTORIUM["surat-disahkan"]} />;
}
