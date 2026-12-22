import { Glove } from './CleanSheetArt'
import GameRow from './GameRow'
import { useLang } from '../i18n/LanguageContext'
import { flagsOf, scoreOf, sheetNumber } from '../lib/cleanSheet'

/** The way in to the day's Clean Sheet. `sheets` is every daily result saved here. */
export default function CleanSheetRow({ today, sheets, onOpen }) {
  const t = useLang().t.cleanSheet
  const flags = flagsOf(sheets, sheetNumber(today))
  const { found, over, clean } = scoreOf(flags)
  return (
    <GameRow
      name="Clean Sheet"
      icon={<Glove className="h-[22px] w-5" />}
      line={clean ? t.doneClean : over ? t.done(found) : flags.length ? t.soFar(found) : t.invite}
      over={over}
      onOpen={onOpen}
    />
  )
}
