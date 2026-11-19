import { AmountAction, MenuAction, ValuePrompt } from '@/components/controls/new-ui/value-prompt/value-prompt';
import { MinusOutlined, PlusOutlined } from '@ant-design/icons';
import { PointerEvent, useEffect, useRef, useState } from 'react';
import { formatStat } from '@/components/controls/new-ui/stat-tiles/stat-tiles';

import './stepper.scss';

export interface StepperMeter {
	// 0 - 1
	fraction: number;
	state: 'healthy' | 'winded' | 'dying';
	// Always written out, never colour alone ("Winded")
	label: string;
}

interface Props {
	label: string;
	value: number;
	// Shown after the value, e.g. "/ 21"
	suffix?: string;
	min?: number;
	max?: number;
	meter?: StepperMeter;
	onChange: (value: number) => void;
	// Tapping the number opens a keypad with these; defaults to a single "Set"
	keypadActions?: AmountAction[];
	// Instead of the keypad, tapping the number offers these (no amount to type)
	menuActions?: MenuAction[];
	// small: for the hero sheet's vitals band (still 44px targets)
	size?: 'default' | 'small';
}

// Long-press on ± repeats: the first repeat after this delay, then at this interval
const REPEAT_DELAY = 400;
const REPEAT_INTERVAL = 90;

/**
 * For values that change every round (docs/new-ui/DESIGN.md → Stepper): big ± buttons either
 * side of the number, an optional meter, and tapping the number to type an amount in one go
 * (a small dialog from medium up, a bottom sheet on phones).
 */
export const Stepper = (props: Props) => {
	// The value is held locally while stepping, so repeated steps add up before the save comes back
	const [ value, setValue ] = useState<number>(props.value);
	const valueRef = useRef<number>(props.value);
	const pressing = useRef<boolean>(false);
	const [ lastPropValue, setLastPropValue ] = useState<number>(props.value);
	if (props.value !== lastPropValue) {
		setLastPropValue(props.value);
		if (!pressing.current) {
			setValue(props.value);
			valueRef.current = props.value;
		}
	}

	const onChangeRef = useRef(props.onChange);
	useEffect(() => {
		onChangeRef.current = props.onChange;
	}, [ props.onChange ]);

	const timers = useRef<{ delay?: number, repeat?: number }>({});
	useEffect(() => () => {
		window.clearTimeout(timers.current.delay);
		window.clearInterval(timers.current.repeat);
	}, []);

	const clamp = (n: number) => {
		let v = n;
		if (props.min !== undefined) {
			v = Math.max(props.min, v);
		}
		if (props.max !== undefined) {
			v = Math.min(props.max, v);
		}
		return v;
	};

	const step = (delta: number) => {
		const next = clamp(valueRef.current + delta);
		if (next === valueRef.current) {
			return;
		}
		valueRef.current = next;
		setValue(next);
		onChangeRef.current(next);
	};

	const startPress = (e: PointerEvent<HTMLButtonElement>, delta: number) => {
		e.currentTarget.setPointerCapture(e.pointerId);
		pressing.current = true;
		step(delta);
		timers.current.delay = window.setTimeout(() => {
			timers.current.repeat = window.setInterval(() => step(delta), REPEAT_INTERVAL);
		}, REPEAT_DELAY);
	};

	const endPress = () => {
		pressing.current = false;
		window.clearTimeout(timers.current.delay);
		window.clearInterval(timers.current.repeat);
	};

	const [ keypadOpen, setKeypadOpen ] = useState<boolean>(false);

	const actions: AmountAction[] = props.keypadActions ?? [
		{ key: 'set', label: 'Set', primary: true, apply: amount => onChangeRef.current(clamp(amount)) }
	];

	const meterClass = props.meter ? `nu-stepper-meter nu-stepper-meter--${props.meter.state}` : '';

	return (
		<div className={props.size === 'small' ? 'nu-stepper nu-stepper--small' : 'nu-stepper'}>
			<div className='nu-stepper-row'>
				<button
					type='button'
					className='nu-stepper-btn'
					aria-label={`Decrease ${props.label}`}
					disabled={props.min !== undefined && value <= props.min}
					onPointerDown={e => startPress(e, -1)}
					onPointerUp={endPress}
					onPointerCancel={endPress}
					onKeyDown={e => {
						if (e.key === 'Enter' || e.key === ' ') {
							e.preventDefault();
							step(-1);
						}
					}}
				>
					<MinusOutlined />
				</button>
				<button
					type='button'
					className='nu-stepper-value'
					aria-label={`${props.label} ${formatStat(value)}${props.suffix ? ` ${props.suffix}` : ''}, ${props.menuActions ? 'more actions' : 'enter an amount'}`}
					onClick={() => setKeypadOpen(true)}
				>
					<b>
						{formatStat(value)}
						{props.suffix ? <span className='nu-stepper-suffix'>{props.suffix}</span> : null}
					</b>
					<small>{props.meter ? `${props.label} · ${props.meter.label}` : props.label}</small>
				</button>
				<button
					type='button'
					className='nu-stepper-btn'
					aria-label={`Increase ${props.label}`}
					disabled={props.max !== undefined && value >= props.max}
					onPointerDown={e => startPress(e, 1)}
					onPointerUp={endPress}
					onPointerCancel={endPress}
					onKeyDown={e => {
						if (e.key === 'Enter' || e.key === ' ') {
							e.preventDefault();
							step(1);
						}
					}}
				>
					<PlusOutlined />
				</button>
			</div>
			{
				props.meter ?
					<div className={meterClass} role='meter' aria-label={`${props.label}: ${props.meter.label}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(props.meter.fraction * 100)}>
						<span style={{ width: `${Math.max(0, Math.min(1, props.meter.fraction)) * 100}%` }} />
					</div>
					: null
			}
			<ValuePrompt
				open={keypadOpen}
				onClose={() => setKeypadOpen(false)}
				title={props.label}
				amountActions={props.menuActions ? undefined : actions}
				menuActions={props.menuActions}
			/>
		</div>
	);
};
