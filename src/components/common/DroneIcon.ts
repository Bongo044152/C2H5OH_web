import { createLucideIcon } from 'lucide-react'

export const Drone = createLucideIcon('Drone', [
  ['path', { d: 'm6 6 12 12M18 6 6 18', key: 'arms' }],
  ['rect', { x: '9', y: '9', width: '6', height: '6', rx: '2', key: 'body' }],
  ...[
    [5, 5],
    [19, 5],
    [5, 19],
    [19, 19],
  ].map(
    ([cx, cy]) =>
      ['circle', { cx: String(cx), cy: String(cy), r: '3', key: 'rotor-' + cx + '-' + cy }] as [
        'circle',
        Record<string, string>,
      ],
  ),
])
