"use client";

import dynamic from "next/dynamic";

/** 지도는 브라우저에서만 그린다 (OpenStreetMap). */
export const Map = dynamic(() => import("./MapClient"), { ssr: false, loading: () => <div className="size-full min-h-60 animate-pulse rounded-ctl bg-fill" /> });
