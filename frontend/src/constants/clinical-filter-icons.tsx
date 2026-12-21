import {
  Activity,
  Boxes,
  Briefcase,
  Calendar,
  CircleDot,
  ClipboardList,
  Clock,
  Layers,
  MapPin,
  Printer,
  Scale,
  Stethoscope,
  Tag,
  UserRound,
  Users,
  Zap,
} from 'lucide-react';

/** Shared icon size for MultiSelectFilter parent rows in Clinical Management consoles. */
const ICON_CLASS = 'size-3.5';

/**
 * Icons for top-level rows in Clinical Management {@link MultiSelectFilter}
 * menus. Reuse these keys so Status / Branch / Date look the same across
 * OASIS, Orders, Periods, etc.
 */
export const clinicalFilterIcon = {
  status: <CircleDot className={ICON_CLASS} />,
  type: <Tag className={ICON_CLASS} />,
  serviceLine: <Briefcase className={ICON_CLASS} />,
  branch: <MapPin className={ICON_CLASS} />,
  date: <Calendar className={ICON_CLASS} />,
  fax: <Printer className={ICON_CLASS} />,
  patientStatus: <UserRound className={ICON_CLASS} />,
  periodStatus: <Layers className={ICON_CLASS} />,
  clinician: <Stethoscope className={ICON_CLASS} />,
  discipline: <Activity className={ICON_CLASS} />,
  complianceWindow: <Scale className={ICON_CLASS} />,
  resourceType: <Boxes className={ICON_CLASS} />,
  action: <Zap className={ICON_CLASS} />,
  taskType: <ClipboardList className={ICON_CLASS} />,
  responsible: <Briefcase className={ICON_CLASS} />,
  assignee: <UserRound className={ICON_CLASS} />,
  age: <Clock className={ICON_CLASS} />,
  patient: <Users className={ICON_CLASS} />,
} as const;
