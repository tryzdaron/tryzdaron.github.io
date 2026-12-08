import { useState, useEffect, useRef } from 'react'

const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// one cell is 10px wide plus a 2px gap
const cellStep = 12

// card padding + border + the weekday label column, used to count how many weeks fit
const sideSpace = 56

// one month label per month, skipped if it would crowd the previous one
function getMonthLabels(visibleDays, firstWeekday) {
  const labels = []
  let lastMonth = -1
  let lastLabelColumn = -10

  visibleDays.forEach((day, i) => {
    const column = Math.floor((i + firstWeekday) / 7)
    const month = new Date(day.date + 'T00:00:00').getMonth()
    if (month !== lastMonth) {
      if (column - lastLabelColumn >= 3) {
        labels.push({ name: monthNames[month], column })
        lastLabelColumn = column
      }
      lastMonth = month
    }
  })

  return labels
}

function ContributionHeatmap({ username }) {
  const [days, setDays] = useState([])
  const [status, setStatus] = useState('loading') // loading | done | error
  const [boxWidth, setBoxWidth] = useState(0)
  const boxRef = useRef(null)

  useEffect(() => {
    fetch(`https://github-contributions-api.jogruber.de/v4/${username}?y=last`)
      .then(res => res.json())
      .then(data => {
        if (!data.contributions) throw new Error('no data')
        setDays(data.contributions)
        setStatus('done')
      })
      .catch(() => setStatus('error'))
  }, [username])

  // watches how wide the space is, so we only draw as many weeks as fit
  useEffect(() => {
    if (status !== 'done' || !boxRef.current) return

    const observer = new ResizeObserver(([entry]) => {
      setBoxWidth(entry.contentRect.width)
    })
    observer.observe(boxRef.current)

    return () => observer.disconnect()
  }, [status])

  if (status === 'loading') return <p className="heatmap-note">loading contributions...</p>
  if (status === 'error') {
    return (
      <img
        className="github-stats-img github-graph-img"
        src="https://github-readme-activity-graph-gamma-sooty.vercel.app/graph?username=tryzdaron&theme=react-dark&bg_color=252526&color=4EC9B0&line=569CD6&point=D4D4D4&border=333333"
        alt="GitHub contribution activity graph"
      />
    )
  }

  const weeksThatFit = Math.max(Math.floor((boxWidth - sideSpace) / cellStep), 4)

  // the first column can start mid week, so leave room for up to 6 empty cells
  const dayCount = Math.min(weeksThatFit * 7 - 6, days.length)
  const visibleDays = days.slice(-dayCount)
  const rangeLabel = dayCount >= 360 ? 'year' : `${Math.max(1, Math.round(dayCount / 30))} months`

  const total = visibleDays.reduce((sum, day) => sum + day.count, 0)

  // empty cells up front so the first day lands on the right weekday row
  const firstWeekday = visibleDays.length > 0 ? new Date(visibleDays[0].date + 'T00:00:00').getDay() : 0
  const padding = Array.from({ length: firstWeekday })

  const monthLabels = getMonthLabels(visibleDays, firstWeekday)

  return (
    <div className="heatmap-box" ref={boxRef}>
      {boxWidth > 0 && visibleDays.length > 0 && (
        <div className="heatmap-card">
          <p className="heatmap-title">
            {total} contributions in the last {rangeLabel}
          </p>

          <div className="heatmap-wrap">
            <div className="heatmap-months">
              {monthLabels.map(label => (
                <span key={label.column} style={{ left: label.column * cellStep }}>{label.name}</span>
              ))}
            </div>

            <div className="heatmap-weekdays">
              <span></span><span>Mon</span><span></span><span>Wed</span><span></span><span>Fri</span><span></span>
            </div>

            <div className="heatmap-grid">
              {padding.map((_, i) => (
                <div key={`pad-${i}`} className="heatmap-cell heatmap-pad"></div>
              ))}
              {visibleDays.map(day => (
                <div
                  key={day.date}
                  className={`heatmap-cell heatmap-level-${day.level}`}
                  title={`${day.count} contributions on ${day.date}`}
                ></div>
              ))}
            </div>
          </div>

          <div className="heatmap-legend">
            Less
            {[0, 1, 2, 3, 4].map(level => (
              <div key={level} className={`heatmap-cell heatmap-level-${level}`}></div>
            ))}
            More
          </div>
        </div>
      )}
    </div>
  )
}

export default ContributionHeatmap