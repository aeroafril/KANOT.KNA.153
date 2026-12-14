import BukuData from "@/components/BukuData";
import { REPORTORIUM } from "@/lib/buku-config";

export default function SuratDibukukan() {
  return <BukuData config={REPORTORIUM["surat-dibukukan"]} />;
}
