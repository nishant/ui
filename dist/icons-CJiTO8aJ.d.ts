import * as react from 'react';
import { SVGProps } from 'react';

/** The handful of icons the shared components need, inlined so the package does not
 *  pin apps to one lucide-react version. 24px grid, 2px stroke, lucide geometry. */
type IconProps = SVGProps<SVGSVGElement> & {
    /** Width and height in px (default 16). The stroke stays 2px. */
    size?: number;
};
declare const XIcon: (p: IconProps) => react.JSX.Element;
declare const CheckCircleIcon: (p: IconProps) => react.JSX.Element;
declare const AlertTriangleIcon: (p: IconProps) => react.JSX.Element;
declare const InfoIcon: (p: IconProps) => react.JSX.Element;
declare const RotateIcon: (p: IconProps) => react.JSX.Element;
declare const LoaderIcon: (p: IconProps) => react.JSX.Element;
declare const SunIcon: (p: IconProps) => react.JSX.Element;
declare const MoonIcon: (p: IconProps) => react.JSX.Element;
declare const MonitorIcon: (p: IconProps) => react.JSX.Element;
declare const ChevronDownIcon: (p: IconProps) => react.JSX.Element;
declare const CheckIcon: (p: IconProps) => react.JSX.Element;
declare const ClockIcon: (p: IconProps) => react.JSX.Element;
/** Three horizontal dots. */
declare const MoreIcon: (p: IconProps) => react.JSX.Element;
declare const BellIcon: (p: IconProps) => react.JSX.Element;
declare const SettingsIcon: (p: IconProps) => react.JSX.Element;
/** A panel with its left column and an arrow pointing in: collapse a sidebar. */
declare const PanelLeftCloseIcon: (p: IconProps) => react.JSX.Element;
/** A panel with its left column and an arrow pointing out: expand a sidebar. */
declare const PanelLeftOpenIcon: (p: IconProps) => react.JSX.Element;
declare const ChevronLeftIcon: (p: IconProps) => react.JSX.Element;
declare const ChevronRightIcon: (p: IconProps) => react.JSX.Element;
declare const CalendarIcon: (p: IconProps) => react.JSX.Element;
declare const PauseIcon: (p: IconProps) => react.JSX.Element;
declare const PlayIcon: (p: IconProps) => react.JSX.Element;
/** A paperclip: attach a file. */
declare const PaperclipIcon: (p: IconProps) => react.JSX.Element;

export { AlertTriangleIcon as A, BellIcon as B, CalendarIcon as C, InfoIcon as I, LoaderIcon as L, MonitorIcon as M, PaperclipIcon as P, RotateIcon as R, SettingsIcon as S, XIcon as X, CheckCircleIcon as a, CheckIcon as b, ChevronDownIcon as c, ChevronLeftIcon as d, ChevronRightIcon as e, ClockIcon as f, MoonIcon as g, MoreIcon as h, PanelLeftCloseIcon as i, PanelLeftOpenIcon as j, PauseIcon as k, PlayIcon as l, SunIcon as m };
