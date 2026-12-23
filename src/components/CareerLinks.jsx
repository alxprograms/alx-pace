import { useState } from 'react'
import { BriefcaseBusiness, FileText } from 'lucide-react'
import FootRow from './FootRow'
import { useLang } from '../i18n/LanguageContext'
import { trackAddToCv, trackJobGuide } from '../lib/analytics'
import { CV_BUTTON, CV_OPENS, cvLink, cvWhat } from '../lib/addToCv'

/** 80,000 Hours' chapter on it, with the rest of their career guide one tap away. In English only. */
const JOB_GUIDE = 'https://80000hours.org/career-guide/how-to-get-a-job/'

/**
 * From a finished module towards a job: that module on a CV, and a guide to
 * getting hired. Both open in a tab of their own.
 *
 * `achieved` is what the learner has finished, in the order of the curriculum.
 * The last of it is what goes on the CV, whether or not it is there already:
 * Pace can't know, so it says what would be added, never that it is still to do.
 *
 * WHETHER THERE IS ANYTHING HERE IS DECIDED ON ARRIVAL
 * In the status card, over the week's lessons, the line would push down the
 * lesson that was just ticked to finish a module, under the finger that ticked
 * it. The medal card has the same button for that moment, so the line waits for
 * the next visit, and once here it stays for the visit, whatever is unticked.
 *
 * The card for the end of the course is about what comes next, so there the
 * guide shows with nothing finished too (`always`).
 */
export default function CareerLinks({ achieved, always = false, className = '' }) {
  const { lang, t } = useLang()
  const last = achieved.at(-1) ?? null
  const [onArrival] = useState(last)
  if (!onArrival && !always) return null

  const milestone = onArrival && (last ?? onArrival)
  const cv = milestone && cvLink(milestone, lang)
  return (
    <div className={className}>
      {cv && (
        <FootRow
          name={CV_BUTTON}
          icon={<FileText size={18} strokeWidth={2.25} className="text-lime" aria-hidden="true" />}
          line={cvWhat(milestone)}
          href={cv}
          elsewhere={CV_OPENS}
          onOpen={() => trackAddToCv(milestone, 'row')}
        />
      )}
      <FootRow
        name={t.jobGuide}
        icon={<BriefcaseBusiness size={18} strokeWidth={2.25} className="text-lime" aria-hidden="true" />}
        line={t.jobGuideBy}
        href={JOB_GUIDE}
        elsewhere={t.opensAnotherSite}
        onOpen={trackJobGuide}
      />
    </div>
  )
}
