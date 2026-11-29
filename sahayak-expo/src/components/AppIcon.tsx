import React from 'react';
import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';

export type IconName =
  | 'mic'
  | 'list'
  | 'message'
  | 'people'
  | 'settings'
  | 'user'
  | 'sun'
  | 'moon'
  | 'chevronDown'
  | 'chevronLeft'
  | 'chevronRight'
  | 'check'
  | 'alert'
  | 'info'
  | 'phone'
  | 'send'
  | 'play'
  | 'plus'
  | 'search'
  | 'stop'
  | 'close'
  | 'share'
  | 'clipboard';

type Props = {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
};

export function AppIcon({ name, size = 20, color = '#1D1C1B', strokeWidth = 1.9 }: Props) {
  const common = {
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'mic' ? (
        <>
          <Path {...common} d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
          <Path {...common} d="M19 10v2a7 7 0 0 1-14 0v-2" />
          <Line {...common} x1="12" x2="12" y1="19" y2="22" />
        </>
      ) : name === 'stop' ? (
        <Rect {...common} x="6" y="6" width="12" height="12" rx="2" fill={color} />
      ) : name === 'list' ? (
        <>
          <Line {...common} x1="8" y1="6" x2="21" y2="6" />
          <Line {...common} x1="8" y1="12" x2="21" y2="12" />
          <Line {...common} x1="8" y1="18" x2="21" y2="18" />
          <Circle cx="4" cy="6" r="1" fill={color} />
          <Circle cx="4" cy="12" r="1" fill={color} />
          <Circle cx="4" cy="18" r="1" fill={color} />
        </>
      ) : name === 'message' ? (
        <Path
          {...common}
          d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
        />
      ) : name === 'people' ? (
        <>
          <Path {...common} d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <Circle {...common} cx="9" cy="7" r="4" />
          <Path {...common} d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <Path {...common} d="M16 3.13a4 4 0 0 1 0 7.75" />
        </>
      ) : name === 'settings' ? (
        <>
          <Line {...common} x1="4" y1="21" x2="4" y2="14" />
          <Line {...common} x1="4" y1="10" x2="4" y2="3" />
          <Line {...common} x1="12" y1="21" x2="12" y2="12" />
          <Line {...common} x1="12" y1="8" x2="12" y2="3" />
          <Line {...common} x1="20" y1="21" x2="20" y2="16" />
          <Line {...common} x1="20" y1="12" x2="20" y2="3" />
          <Line {...common} x1="2" y1="14" x2="6" y2="14" />
          <Line {...common} x1="10" y1="8" x2="14" y2="8" />
          <Line {...common} x1="18" y1="16" x2="22" y2="16" />
        </>
      ) : name === 'user' ? (
        <>
          <Path {...common} d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
          <Circle {...common} cx="12" cy="7" r="4" />
        </>
      ) : name === 'sun' ? (
        <>
          <Circle {...common} cx="12" cy="12" r="4" />
          <Path {...common} d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </>
      ) : name === 'moon' ? (
        <Path {...common} d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
      ) : name === 'chevronDown' ? (
        <Polyline {...common} points="6 9 12 15 18 9" />
      ) : name === 'chevronLeft' ? (
        <Polyline {...common} points="15 18 9 12 15 6" />
      ) : name === 'chevronRight' ? (
        <Polyline {...common} points="9 18 15 12 9 6" />
      ) : name === 'check' ? (
        <Polyline {...common} points="20 6 9 17 4 12" />
      ) : name === 'alert' ? (
        <>
          <Path {...common} d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
          <Line {...common} x1="12" y1="9" x2="12" y2="13" />
          <Line {...common} x1="12" y1="17" x2="12.01" y2="17" />
        </>
      ) : name === 'info' ? (
        <>
          <Circle {...common} cx="12" cy="12" r="10" />
          <Line {...common} x1="12" y1="16" x2="12" y2="12" />
          <Line {...common} x1="12" y1="8" x2="12.01" y2="8" />
        </>
      ) : name === 'phone' ? (
        <Path
          {...common}
          d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"
        />
      ) : name === 'send' ? (
        <>
          <Path {...common} d="m22 2-7 20-4-9-9-4Z" />
          <Path {...common} d="M22 2 11 13" />
        </>
      ) : name === 'play' ? (
        <Polyline {...common} points="8 5 19 12 8 19 8 5" fill={color} />
      ) : name === 'plus' ? (
        <>
          <Line {...common} x1="12" y1="5" x2="12" y2="19" />
          <Line {...common} x1="5" y1="12" x2="19" y2="12" />
        </>
      ) : name === 'search' ? (
        <>
          <Circle {...common} cx="11" cy="11" r="8" />
          <Line {...common} x1="21" y1="21" x2="16.65" y2="16.65" />
        </>
      ) : name === 'close' ? (
        <>
          <Line {...common} x1="18" y1="6" x2="6" y2="18" />
          <Line {...common} x1="6" y1="6" x2="18" y2="18" />
        </>
      ) : name === 'share' ? (
        <>
          <Circle {...common} cx="18" cy="5" r="3" />
          <Circle {...common} cx="6" cy="12" r="3" />
          <Circle {...common} cx="18" cy="19" r="3" />
          <Line {...common} x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
          <Line {...common} x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
        </>
      ) : (
        <>
          <Rect {...common} x="8" y="2" width="8" height="4" rx="1" />
          <Path {...common} d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
        </>
      )}
    </Svg>
  );
}
