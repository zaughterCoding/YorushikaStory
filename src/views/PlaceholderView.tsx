import { Panel } from '../components/layout/Panel'

export function PlaceholderView({ title, note }: { title: string; note: string }) {
  return (
    <Panel title={title} className="min-h-[60vh] lg:h-full" bodyClassName="grid place-items-center p-8">
      <p className="text-center text-sm text-mist">{note}</p>
    </Panel>
  )
}
