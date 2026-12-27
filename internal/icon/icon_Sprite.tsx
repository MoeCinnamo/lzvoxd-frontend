import type { CSSProperties } from "react";
import iconsRegularUrl from "@/internal/assets/icons-regular.webp";
import iconsSolidUrl from "@/internal/assets/icons-solid.webp";
import {
  ICON_MANIFEST,
  type IconPack,
  type IconRegularName,
  type IconSolidName,
} from "./icon_manifest";

const ICON_PACK_URLS: Record<IconPack, string> = {
  solid: iconsSolidUrl,
  regular: iconsRegularUrl,
};

export type IconSpriteProps =
  | {
      readonly pack?: "solid";
      readonly name: IconSolidName;
      readonly size?: number;
      readonly className?: string;
      readonly label?: string;
    }
  | {
      readonly pack: "regular";
      readonly name: IconRegularName;
      readonly size?: number;
      readonly className?: string;
      readonly label?: string;
    };

/**
 * Computes CSS mask positioning styles to clip a single glyph from its
 * corresponding transparent WebP atlas (scaled to the requested size).
 */
function icon_computeStyle(pack: IconPack, name: string, size: number): CSSProperties {
  const atlas = ICON_MANIFEST[pack];
  const rect = atlas.icons[name];
  if (!rect) {
    console.warn(`[WARN] Unknown icon "${name}" in pack "${pack}"`);
    return { width: size, height: size, display: "inline-block" };
  }

  const scaleX = size / rect.w;
  const scaleY = size / rect.h;
  const sheetUrl = ICON_PACK_URLS[pack];
  const maskSize = `${atlas.width * scaleX}px ${atlas.height * scaleY}px`;
  const maskPosition = `${-rect.x * scaleX}px ${-rect.y * scaleY}px`;

  return {
    display: "inline-block",
    flexShrink: 0,
    width: size,
    height: size,
    backgroundColor: "currentColor",
    maskImage: `url("${sheetUrl}")`,
    WebkitMaskImage: `url("${sheetUrl}")`,
    maskRepeat: "no-repeat",
    WebkitMaskRepeat: "no-repeat",
    maskSize,
    WebkitMaskSize: maskSize,
    maskPosition,
    WebkitMaskPosition: maskPosition,
  };
}

/**
 * Renders a single icon clipped from its style-specific transparent WebP sprite
 * atlas, inheriting text color via CSS currentColor masking.
 *
 * @param props Icon pack ("solid" | "regular"), icon name, pixel size, and optional accessibility label.
 * @returns Masked span element displaying the requested icon glyph.
 */
export function icon_Sprite(props: IconSpriteProps) {
  const pack: IconPack = props.pack ?? "solid";
  const size = props.size ?? 16;
  const style = icon_computeStyle(pack, props.name, size);

  if (props.label) {
    return (
      <span
        role="img"
        aria-label={props.label}
        className={props.className}
        style={style}
      />
    );
  }
  return <span aria-hidden="true" className={props.className} style={style} />;
}
