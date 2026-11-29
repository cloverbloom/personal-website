import Image from "next/image";
import Link from "next/link";

import cloverbloomLogo from "@/assets/images/cloverbloom.webp";

export function CloverbloomMark() {
  return (
    <Link
      href="https://www.cloverbloom.co"
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-8 right-8"
    >
      <Image src={cloverbloomLogo} alt="Cloverbloom Logo" style={{ width: "35px", height: "auto" }} />
    </Link>
  );
}
