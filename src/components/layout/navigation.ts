import { Activity, LayoutDashboard, Settings2, Shapes } from 'lucide-react'
import { Drone } from '../common/DroneIcon'

export const navigation = [
  {
    path: '/',
    label: '系統總覽',
    icon: LayoutDashboard,
    description: '查看目前任務、隊形及機群的模擬狀態。',
  },
  {
    path: '/drones',
    label: '無人機管理',
    icon: Drone,
    description: '調整機群數量、顯示 ID 及每架無人機的飛控類型。',
  },
  {
    path: '/formations',
    label: '隊形設定',
    icon: Shapes,
    description: '編輯起始與目標隊形的靜態展示座標。',
  },
  {
    path: '/monitor',
    label: '即時狀態監控',
    icon: Activity,
    description: '查看各機的模擬遙測資料，並測試異常警告。',
  },
  {
    path: '/settings',
    label: '系統設定',
    icon: Settings2,
    description: '管理模擬資料來源、警告門檻與本機設定。',
  },
]
