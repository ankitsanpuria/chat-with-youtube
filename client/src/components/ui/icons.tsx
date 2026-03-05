import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  faChartPie,
  faUsers,
  faBuilding,
  faShieldHalved,
  faBolt,
  faLayerGroup,
  faPlus,
  faMagnifyingGlass,
  faChevronDown,
  faChevronRight,
  faRightFromBracket,
  faGear,
  faXmark,
  faEye,
  faPenToSquare,
  faTrash,
  faFilter,
  faEllipsisVertical,
  faArrowRight,
  faPalette,
  faChartLine,
  faUserCheck,
  faHeartPulse,
  faFolderOpen,
  faBars,
  faLock,
  faEnvelope,
  faUser,
  faInbox,
} from '@fortawesome/free-solid-svg-icons'
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core'

type IconProps = {
  size?: number
  className?: string
  'aria-hidden'?: boolean
}

function createIcon(iconDef: IconDefinition) {
  return function Icon({ size = 20, className = '' }: IconProps) {
    return (
      <FontAwesomeIcon
        icon={iconDef}
        style={{ width: size, height: size }}
        className={className}
      />
    )
  }
}

// Navigation
export const LayoutDashboard = createIcon(faChartPie)
export const Users = createIcon(faUsers)
export const Building2 = createIcon(faBuilding)
export const Shield = createIcon(faShieldHalved)
export const Zap = createIcon(faBolt)
export const Layers = createIcon(faLayerGroup)

// Actions
export const Plus = createIcon(faPlus)
export const Search = createIcon(faMagnifyingGlass)
export const ChevronDown = createIcon(faChevronDown)
export const ChevronRight = createIcon(faChevronRight)
export const LogOut = createIcon(faRightFromBracket)
export const Settings = createIcon(faGear)
export const X = createIcon(faXmark)
export const Eye = createIcon(faEye)
export const Edit = createIcon(faPenToSquare)
export const Trash2 = createIcon(faTrash)
export const Filter = createIcon(faFilter)
export const MoreVertical = createIcon(faEllipsisVertical)
export const ArrowRight = createIcon(faArrowRight)
export const Palette = createIcon(faPalette)
export const TrendingUp = createIcon(faChartLine)
export const UserCheck = createIcon(faUserCheck)
export const Activity = createIcon(faHeartPulse)
export const FolderOpen = createIcon(faFolderOpen)
export const Menu = createIcon(faBars)
export const Lock = createIcon(faLock)
export const Mail = createIcon(faEnvelope)
export const User = createIcon(faUser)
export const Inbox = createIcon(faInbox)
