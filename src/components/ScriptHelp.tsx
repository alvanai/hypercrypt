import { Dialog } from './Dialog'

interface ScriptHelpProps {
  onClose: () => void
}

export function ScriptHelp({ onClose }: ScriptHelpProps) {
  return (
    <Dialog
      title="HYPERTALK, ABRIDGED"
      kicker="Small, case-insensitive, and just enough to raise a story."
      onClose={onClose}
      wide
      actions={
        <button type="button" className="btn btn--primary" onClick={onClose}>
          GOT IT
        </button>
      }
    >
      <div className="help-grid">
        <section>
          <h3>HANDLERS</h3>
          <p>Buttons run <code>on click</code>. Cards run <code>on openCard</code> every time you enter them.</p>
          <pre>{`on click
  answer "The door stays shut."
end click`}</pre>
        </section>
        <section>
          <h3>MOVE</h3>
          <pre>{`go to card "Attic"
go next
go prev
go first
go last`}</pre>
        </section>
        <section>
          <h3>FIELDS + VARIABLES</h3>
          <p>Fields live on a card. Variables live for the whole player session.</p>
          <pre>{`put "candle" into inventory
put inventory into field "status"
put field "name" into guest
add 1 to field "score"`}</pre>
        </section>
        <section>
          <h3>ASK + DECIDE</h3>
          <pre>{`if field "code" is "HOLLOW" then
  go to card "Attic"
else
  answer "That was not its name."
end if`}</pre>
          <p><code>is</code>, <code>is not</code>, <code>contains</code>, <code>does not contain</code>, <code>and</code>, <code>or</code>, <code>not</code>.</p>
        </section>
        <section>
          <h3>STAGE DIRECTIONS</h3>
          <pre>{`show "ghost"
hide field "status"
play "thunder"
answer "Boo."`}</pre>
        </section>
        <section>
          <h3>MESSAGE BOX</h3>
          <p>Press <kbd>Ctrl</kbd>+<kbd>M</kbd> in the player and type a line of HyperTalk. Try it:</p>
          <pre>{`put "candle" into inventory
go to card "Attic"`}</pre>
        </section>
      </div>
      <p className="help-footnote">
        Text values are case-insensitive when compared. Use <code>&amp;</code> to join text, and <code>--</code> for comments.
        The script parser is property-tested with fast-check; see <code>src/lib/script</code>.
      </p>
    </Dialog>
  )
}
