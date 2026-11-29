"use client";

import { motion, type UseInViewOptions } from "framer-motion";
import Image from "next/image";

import photo from "@/assets/images/photo.webp";
import { InView } from "@/components/in-view";

const viewOptions: UseInViewOptions = { once: true, margin: "0px 0px -100px 0px" };

const photoVariants = {
  hidden: { opacity: 0, scale: 0.8, filter: "blur(10px)" },
  visible: { opacity: 1, scale: 1, filter: "blur(0px)" },
};

export function HomepagePhoto() {
  return (
    <InView viewOptions={viewOptions}>
      <motion.div variants={photoVariants} className="w-full">
        <Image
          src={photo}
          alt="I wanna be this and I wanna be that"
          className="w-full rounded-lg object-cover"
          style={{ height: "auto" }}
        />
      </motion.div>
    </InView>
  );
}
