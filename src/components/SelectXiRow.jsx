import GameRow from './GameRow'
import { Shirt } from './SelectXiArt'
import { useLang } from '../i18n/LanguageContext'
import { callsOf, scoreOf, teamNumber } from '../lib/selectXi'

/** The way in to the day's Select XI. `teams` is every daily team saved here. */
export default function SelectXiRow({ today, teams, onOpen }) {
  const t = useLang().t.selectXi
  const calls = callsOf(teams, teamNumber(today))
  const { called, full, over } = scoreOf(calls)
  return (
    <GameRow
      name="Select XI"
      icon={<Shirt look="in" className="h-[22px] w-6" />}
      line={full ? t.doneFull : over ? t.done(called) : calls.length ? t.soFar(called) : t.invite}
      over={over}
      onOpen={onOpen}
    />
  )
}
