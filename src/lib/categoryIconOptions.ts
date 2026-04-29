import type { ComponentType } from 'react';
import type { SvgIconProps } from '@mui/material/SvgIcon';
import BatteryChargingFullOutlined from '@mui/icons-material/BatteryChargingFullOutlined';
import BatteryFullOutlined from '@mui/icons-material/BatteryFullOutlined';
import BluetoothOutlined from '@mui/icons-material/BluetoothOutlined';
import BuildCircleOutlined from '@mui/icons-material/BuildCircleOutlined';
import BuildOutlined from '@mui/icons-material/BuildOutlined';
import CableOutlined from '@mui/icons-material/CableOutlined';
import CameraAltOutlined from '@mui/icons-material/CameraAltOutlined';
import CategoryOutlined from '@mui/icons-material/CategoryOutlined';
import ConstructionOutlined from '@mui/icons-material/ConstructionOutlined';
import CropPortraitOutlined from '@mui/icons-material/CropPortraitOutlined';
import DesktopWindowsOutlined from '@mui/icons-material/DesktopWindowsOutlined';
import DeveloperBoardOutlined from '@mui/icons-material/DeveloperBoardOutlined';
import DevicesOtherOutlined from '@mui/icons-material/DevicesOtherOutlined';
import DevicesOutlined from '@mui/icons-material/DevicesOutlined';
import ElectricBoltOutlined from '@mui/icons-material/ElectricBoltOutlined';
import ExtensionOutlined from '@mui/icons-material/ExtensionOutlined';
import FlashlightOnOutlined from '@mui/icons-material/FlashlightOnOutlined';
import FlashOnOutlined from '@mui/icons-material/FlashOnOutlined';
import FilterFramesOutlined from '@mui/icons-material/FilterFramesOutlined';
import FilterNoneOutlined from '@mui/icons-material/FilterNoneOutlined';
import FitScreenOutlined from '@mui/icons-material/FitScreenOutlined';
import FlipToFrontOutlined from '@mui/icons-material/FlipToFrontOutlined';
import GamepadOutlined from '@mui/icons-material/GamepadOutlined';
import GraphicEqOutlined from '@mui/icons-material/GraphicEqOutlined';
import HandymanOutlined from '@mui/icons-material/HandymanOutlined';
import HeadphonesOutlined from '@mui/icons-material/HeadphonesOutlined';
import HeadsetMicOutlined from '@mui/icons-material/HeadsetMicOutlined';
import HomeRepairServiceOutlined from '@mui/icons-material/HomeRepairServiceOutlined';
import HubOutlined from '@mui/icons-material/HubOutlined';
import KeyboardAltOutlined from '@mui/icons-material/KeyboardAltOutlined';
import LaptopMacOutlined from '@mui/icons-material/LaptopMacOutlined';
import LayersOutlined from '@mui/icons-material/LayersOutlined';
import LockOutlined from '@mui/icons-material/LockOutlined';
import MemoryOutlined from '@mui/icons-material/MemoryOutlined';
import MonitorOutlined from '@mui/icons-material/MonitorOutlined';
import MouseOutlined from '@mui/icons-material/MouseOutlined';
import PictureInPictureAltOutlined from '@mui/icons-material/PictureInPictureAltOutlined';
import PhoneAndroidOutlined from '@mui/icons-material/PhoneAndroidOutlined';
import PhoneIphoneOutlined from '@mui/icons-material/PhoneIphoneOutlined';
import PhonelinkOutlined from '@mui/icons-material/PhonelinkOutlined';
import PowerOutlined from '@mui/icons-material/PowerOutlined';
import PrecisionManufacturingOutlined from '@mui/icons-material/PrecisionManufacturingOutlined';
import QrCodeScannerOutlined from '@mui/icons-material/QrCodeScannerOutlined';
import RouterOutlined from '@mui/icons-material/RouterOutlined';
import ScreenLockPortraitOutlined from '@mui/icons-material/ScreenLockPortraitOutlined';
import ScreenshotMonitorOutlined from '@mui/icons-material/ScreenshotMonitorOutlined';
import ScreenshotOutlined from '@mui/icons-material/ScreenshotOutlined';
import SdCardOutlined from '@mui/icons-material/SdCardOutlined';
import SecurityOutlined from '@mui/icons-material/SecurityOutlined';
import SettingsInputHdmiOutlined from '@mui/icons-material/SettingsInputHdmiOutlined';
import SettingsSuggestOutlined from '@mui/icons-material/SettingsSuggestOutlined';
import ShieldOutlined from '@mui/icons-material/ShieldOutlined';
import SimCardOutlined from '@mui/icons-material/SimCardOutlined';
import SmartDisplayOutlined from '@mui/icons-material/SmartDisplayOutlined';
import SmartphoneOutlined from '@mui/icons-material/SmartphoneOutlined';
import SpeakerOutlined from '@mui/icons-material/SpeakerOutlined';
import StayCurrentPortraitOutlined from '@mui/icons-material/StayCurrentPortraitOutlined';
import StorageOutlined from '@mui/icons-material/StorageOutlined';
import TabUnselectedOutlined from '@mui/icons-material/TabUnselectedOutlined';
import TabletMacOutlined from '@mui/icons-material/TabletMacOutlined';
import TuneOutlined from '@mui/icons-material/TuneOutlined';
import TvOutlined from '@mui/icons-material/TvOutlined';
import UsbOutlined from '@mui/icons-material/UsbOutlined';
import VideocamOutlined from '@mui/icons-material/VideocamOutlined';
import ViewCarouselOutlined from '@mui/icons-material/ViewCarouselOutlined';
import ViewWeekOutlined from '@mui/icons-material/ViewWeekOutlined';
import WatchOutlined from '@mui/icons-material/WatchOutlined';
import WallpaperOutlined from '@mui/icons-material/WallpaperOutlined';
import WifiOutlined from '@mui/icons-material/WifiOutlined';

export interface CategoryIconOption {
  Icon: ComponentType<SvgIconProps>;
  key: string;
  label: string;
}

export const CATEGORY_ICON_OPTIONS: CategoryIconOption[] = [
  { key: 'smartphone', label: 'Smartphone', Icon: SmartphoneOutlined },
  { key: 'phone-android', label: 'Phone Android', Icon: PhoneAndroidOutlined },
  { key: 'phone-iphone', label: 'Phone iPhone', Icon: PhoneIphoneOutlined },
  { key: 'tablet', label: 'Tablet', Icon: TabletMacOutlined },
  { key: 'laptop', label: 'Laptop', Icon: LaptopMacOutlined },
  { key: 'desktop', label: 'Desktop', Icon: DesktopWindowsOutlined },
  { key: 'monitor', label: 'Monitor', Icon: MonitorOutlined },
  { key: 'smart-display', label: 'Smart Display', Icon: SmartDisplayOutlined },
  { key: 'screen-display', label: 'Screen Display', Icon: ScreenshotMonitorOutlined },
  { key: 'display-panel', label: 'Display Panel', Icon: ViewCarouselOutlined },
  { key: 'display-frame', label: 'Display Frame', Icon: FitScreenOutlined },
  { key: 'lcd-assembly', label: 'LCD Assembly', Icon: ViewWeekOutlined },
  { key: 'display-glass', label: 'Display Glass', Icon: StayCurrentPortraitOutlined },
  { key: 'tempered-glass', label: 'Tempered Glass', Icon: CropPortraitOutlined },
  { key: 'screen-protector', label: 'Screen Protector', Icon: FilterFramesOutlined },
  { key: 'screen-guard', label: 'Screen Guard', Icon: ScreenshotOutlined },
  { key: 'back-cover', label: 'Back Cover', Icon: FlipToFrontOutlined },
  { key: 'phone-case', label: 'Phone Case', Icon: TabUnselectedOutlined },
  { key: 'layers', label: 'Layers', Icon: LayersOutlined },
  { key: 'glass-layer', label: 'Glass Layer', Icon: FilterNoneOutlined },
  { key: 'inner-display', label: 'Inner Display', Icon: PictureInPictureAltOutlined },
  { key: 'wallpaper', label: 'Wallpaper', Icon: WallpaperOutlined },
  { key: 'headphones', label: 'Headphones', Icon: HeadphonesOutlined },
  { key: 'headset', label: 'Headset', Icon: HeadsetMicOutlined },
  { key: 'speaker', label: 'Speaker', Icon: SpeakerOutlined },
  { key: 'watch', label: 'Watch', Icon: WatchOutlined },
  { key: 'camera', label: 'Camera', Icon: CameraAltOutlined },
  { key: 'video', label: 'Video', Icon: VideocamOutlined },
  { key: 'memory', label: 'Memory', Icon: MemoryOutlined },
  { key: 'storage', label: 'Storage', Icon: StorageOutlined },
  { key: 'sd-card', label: 'SD Card', Icon: SdCardOutlined },
  { key: 'sim-card', label: 'SIM Card', Icon: SimCardOutlined },
  { key: 'battery-charging', label: 'Battery Charging', Icon: BatteryChargingFullOutlined },
  { key: 'battery-full', label: 'Battery Full', Icon: BatteryFullOutlined },
  { key: 'power', label: 'Power', Icon: PowerOutlined },
  { key: 'electric-bolt', label: 'Electric Bolt', Icon: ElectricBoltOutlined },
  { key: 'flash', label: 'Flash', Icon: FlashOnOutlined },
  { key: 'flashlight', label: 'Flashlight', Icon: FlashlightOnOutlined },
  { key: 'cable', label: 'Cable', Icon: CableOutlined },
  { key: 'usb', label: 'USB', Icon: UsbOutlined },
  { key: 'bluetooth', label: 'Bluetooth', Icon: BluetoothOutlined },
  { key: 'wifi', label: 'Wi-Fi', Icon: WifiOutlined },
  { key: 'router', label: 'Router', Icon: RouterOutlined },
  { key: 'hdmi', label: 'HDMI', Icon: SettingsInputHdmiOutlined },
  { key: 'devices', label: 'Devices', Icon: DevicesOutlined },
  { key: 'other-devices', label: 'Other Devices', Icon: DevicesOtherOutlined },
  { key: 'phonelink', label: 'Phonelink', Icon: PhonelinkOutlined },
  { key: 'keyboard', label: 'Keyboard', Icon: KeyboardAltOutlined },
  { key: 'mouse', label: 'Mouse', Icon: MouseOutlined },
  { key: 'qr-scanner', label: 'QR Scanner', Icon: QrCodeScannerOutlined },
  { key: 'shield', label: 'Shield', Icon: ShieldOutlined },
  { key: 'security', label: 'Security', Icon: SecurityOutlined },
  { key: 'lock', label: 'Lock', Icon: LockOutlined },
  { key: 'screen-lock', label: 'Screen Lock', Icon: ScreenLockPortraitOutlined },
  { key: 'build', label: 'Build', Icon: BuildOutlined },
  { key: 'build-circle', label: 'Build Circle', Icon: BuildCircleOutlined },
  { key: 'handyman', label: 'Handyman', Icon: HandymanOutlined },
  { key: 'construction', label: 'Construction', Icon: ConstructionOutlined },
  { key: 'precision', label: 'Precision', Icon: PrecisionManufacturingOutlined },
  { key: 'repair-service', label: 'Repair Service', Icon: HomeRepairServiceOutlined },
  { key: 'hub', label: 'Hub', Icon: HubOutlined },
  { key: 'developer-board', label: 'Developer Board', Icon: DeveloperBoardOutlined },
  { key: 'equalizer', label: 'Equalizer', Icon: GraphicEqOutlined },
  { key: 'gamepad', label: 'Gamepad', Icon: GamepadOutlined },
  { key: 'tune', label: 'Tune', Icon: TuneOutlined },
  { key: 'settings', label: 'Settings', Icon: SettingsSuggestOutlined },
  { key: 'extension', label: 'Extension', Icon: ExtensionOutlined },
  { key: 'category', label: 'Category', Icon: CategoryOutlined },
  { key: 'television', label: 'Television', Icon: TvOutlined },
];

export const DEFAULT_CATEGORY_ICON_KEY = CATEGORY_ICON_OPTIONS[0]?.key ?? 'smartphone';

const CATEGORY_ICON_OPTIONS_BY_KEY = new Map(
  CATEGORY_ICON_OPTIONS.map((option) => [option.key, option] as const)
);

function hashValue(value: string) {
  return value.split('').reduce((hash, character) => hash * 31 + character.charCodeAt(0), 7);
}

export function getCategoryIconOption(iconKey?: string | null) {
  return CATEGORY_ICON_OPTIONS_BY_KEY.get(iconKey ?? '') ?? null;
}

export function getDefaultCategoryIconKey(seed?: string | null) {
  const normalizedSeed = seed?.trim().toLowerCase() ?? '';

  if (!normalizedSeed) {
    return DEFAULT_CATEGORY_ICON_KEY;
  }

  const index = Math.abs(hashValue(normalizedSeed)) % CATEGORY_ICON_OPTIONS.length;
  return CATEGORY_ICON_OPTIONS[index]?.key ?? DEFAULT_CATEGORY_ICON_KEY;
}
