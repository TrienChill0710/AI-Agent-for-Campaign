// 'use client';

// import { CSSProperties } from 'react';
// import Image, { ImageProps } from 'next/image';
// import { IconsStaticEnum } from '@/enums/app.enum';

// export interface IIconProps extends Omit<ImageProps, 'style' | 'className' | 'src' | 'alt'> {
//   src?: string;
//   className?: string;
//   imageClass?: string;
//   style?: CSSProperties;
//   imageStyle?: CSSProperties;
//   name?: keyof typeof IconsStaticEnum;
// }

// export default function Icon({ style, name, src, imageStyle, className = '', imageClass = '', ...rest }: IIconProps) {
//   const iconSrc = src ?? (name && IconsStaticEnum[name]);

//   return iconSrc ? (
//     <div className={`relative ${className}`} style={style}>
//       <Image
//         {...rest}
//         fill
//         src={iconSrc}
//         style={imageStyle}
//         alt={name ?? 'icon'}
//         className={`object-cover size-full ${imageClass}`}
//       />
//     </div>
//   ) : null;
// }
