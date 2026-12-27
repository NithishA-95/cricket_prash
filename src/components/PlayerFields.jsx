import { PLAYING_ROLES, BATTING_STYLES, BOWLING_STYLES, JERSEY_SIZES } from '../utils/options';

const Select = ({ label, options, ...props }) => (
  <label className="field">
    <span>{label}</span>
    <select {...props}>
      {options.map((option) => <option key={option}>{option}</option>)}
    </select>
  </label>
);

const PlayerFields = ({ values, onChange }) => {
  const bind = (name) => ({
    name,
    value: values[name],
    onChange: (e) => onChange(name, e.target.value)
  });

  return (
    <div className="form-grid">
      <label className="field">
        <span>Full name</span>
        <input {...bind('fullName')} type="text" required maxLength={80} autoComplete="name" />
      </label>
      <label className="field">
        <span>Mobile number</span>
        <input {...bind('mobileNumber')} type="tel" required inputMode="numeric" pattern="[0-9]{10}" title="Enter a 10 digit mobile number" placeholder="10 digits" autoComplete="tel-national" />
      </label>
      <Select label="Playing role" options={PLAYING_ROLES} {...bind('playingRole')} />
      <Select label="Batting style" options={BATTING_STYLES} {...bind('battingStyle')} />
      <Select label="Bowling style" options={BOWLING_STYLES} {...bind('bowlingStyle')} />
      <div className="field-pair">
        <label className="field">
          <span>Jersey number</span>
          <input {...bind('jerseyNumber')} type="number" required min="0" max="999" step="1" placeholder="0–999" />
        </label>
        <Select label="Jersey size" options={JERSEY_SIZES} {...bind('jerseySize')} />
      </div>
    </div>
  );
};

export default PlayerFields;
