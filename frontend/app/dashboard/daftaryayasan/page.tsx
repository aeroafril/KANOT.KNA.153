import BukuData from "@/components/BukuData";
import { REGISTRASI } from "@/lib/buku-config";

export default function DaftarYayasan() {
  return <BukuData config={REGISTRASI.yayasan} />;
}
