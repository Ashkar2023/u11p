import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "wouter";
import data from "../data.json";
import SafeImage from "../components/safe-image";
import userImage from "../assets/user.webp";
import fifaShield from "../assets/fifa-player-shield.webp";
import { PageLayout } from "../layout";
import { BackIcon } from "../icons";
import {
    copyToClipboard,
    findBestPlayerMatch,
    getDefaultLineupTeamIds,
    normalizePastedName,
    writeLineupState,
} from "../utils/lineup-creator.util";

const visiblePlayers = data.players.filter((player) => !player.hidden);
const playersById = new Map(visiblePlayers.map((player) => [player.id, player]));
const defaultTeamIds = getDefaultLineupTeamIds(data.teams);
const steps = ["players", "captains", "toss", "draft", "complete"];
const stepLabels = ["Players", "Captains", "Toss", "Calling", "Done"];
const captainLineupSlot = 5;
const calledPlayerSlotOrder = [0, 1, 2, 3, 4, 6, 7, 8, 9, 10];
const portraitMask = {
    maskImage: "linear-gradient(to bottom, black 70%, transparent 100%)",
    WebkitMaskImage: "linear-gradient(to bottom, black 70%, transparent 100%)",
};

const teamStyles = [
    {
        accent: "text-amber-300",
        border: "border-amber-400/50",
        background: "bg-amber-400/10",
        button: "bg-amber-400 text-amber-950 hover:bg-amber-300",
        ring: "ring-amber-300",
    },
    {
        accent: "text-sky-300",
        border: "border-sky-400/50",
        background: "bg-sky-400/10",
        button: "bg-sky-400 text-sky-950 hover:bg-sky-300",
        ring: "ring-sky-300",
    },
];

function parseIdList(value) {
    const seen = new Set();
    return (value ?? "")
        .split(",")
        .map((entry) => Number(entry))
        .filter((id) => playersById.has(id) && !seen.has(id) && seen.add(id));
}

function parseCaptainList(value, roster) {
    const entries = (value ?? "").split(",").slice(0, 2);
    const captains = [0, 1].map((index) => {
        const id = Number(entries[index]);
        return playersById.has(id) && roster.includes(id) ? id : null;
    });
    if (captains[0] !== null && captains[0] === captains[1]) captains[1] = null;
    return captains;
}

function getDraftTeams(teamIds) {
    return teamIds.map((teamId) => data.teams.find((team) => team.id === teamId));
}

function readDraftState(searchParams) {
    const roster = parseIdList(searchParams.get("players"));
    const captains = parseCaptainList(searchParams.get("captains"), roster);
    const captainSet = new Set(captains.filter(Boolean));
    const requestedTeamIds = [Number(searchParams.get("teamAId")), Number(searchParams.get("teamBId"))];
    const hasValidTeamPair = requestedTeamIds.every((id) => data.teams.some((team) => team.id === id))
        && requestedTeamIds[0] !== requestedTeamIds[1];
    const teamIds = hasValidTeamPair ? requestedTeamIds : defaultTeamIds;
    const picks = parseIdList(searchParams.get("picks"))
        .filter((id) => roster.includes(id) && !captainSet.has(id))
        .slice(0, 20);
    const winnerValue = Number(searchParams.get("first"));
    const tossWinner = winnerValue === 0 || winnerValue === 1 ? winnerValue : null;
    const requestedStep = searchParams.get("step");

    let step = steps.includes(requestedStep) ? requestedStep : "players";
    if (roster.length !== 22) step = "players";
    else if (!captains.every(Boolean) && steps.indexOf(step) > 1) step = "captains";
    else if (tossWinner === null && steps.indexOf(step) > 2) step = "toss";
    else if (picks.length !== 20 && step === "complete") step = "draft";

    return { roster, captains, tossWinner, picks, step, teamIds };
}

function randomIndex(length) {
    if (globalThis.crypto?.getRandomValues) {
        const value = new Uint32Array(1);
        globalThis.crypto.getRandomValues(value);
        return value[0] % length;
    }
    return Math.floor(Math.random() * length);
}

function buildTeamRosters(captains, picks, tossWinner) {
    const teamRosters = [[captains[0]].filter(Boolean), [captains[1]].filter(Boolean)];
    if (tossWinner === null) return teamRosters;
    picks.forEach((playerId, index) => teamRosters[(tossWinner + index) % 2].push(playerId));
    return teamRosters;
}

function getDraftText(teamRosters, teamIds) {
    const draftTeams = getDraftTeams(teamIds);
    return teamRosters.map((playerIds, teamIndex) => {
        const captain = playersById.get(playerIds[0]);
        const calls = playerIds.slice(1).map((id, index) => `${index + 1}. ${playersById.get(id)?.name ?? "Player"}`).join("\n");
        return `${draftTeams[teamIndex]?.name ?? `Team ${teamIndex + 1}`}\nCaptain: ${captain?.name ?? "—"}\n${calls}`;
    }).join("\n\n");
}

function getLineupCreatorHref(teamRosters, teamIds) {
    const slots = teamRosters.map((playerIds) => {
        const teamSlots = Array(11).fill(null);
        teamSlots[captainLineupSlot] = playerIds[0] ?? null;
        playerIds.slice(1).forEach((playerId, index) => {
            teamSlots[calledPlayerSlotOrder[index]] = playerId;
        });
        return teamSlots;
    });
    const lineups = slots.map((teamSlots, index) => ({
        teamId: teamIds[index],
        playerIds: teamSlots.filter(Boolean),
    }));
    const params = writeLineupState({
        step: "lineup",
        pool: [],
        targets: [11, 11],
        slots,
        lineups,
    });
    return `/tools/lineup-creator?${params.toString()}`;
}

function ChevronIcon({ expanded }) {
    return (
        <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={expanded ? "m6 15 6-6 6 6" : "m6 9 6 6 6-6"} />
        </svg>
    );
}

function DetailsButton({ expanded, onClick }) {
    return (
        <button type="button" onClick={onClick} className="flex shrink-0 items-center gap-1 rounded-lg border border-white/10 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-bold text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white" aria-expanded={expanded}>
            Details
            <ChevronIcon expanded={expanded} />
        </button>
    );
}

function UndoIcon() {
    return (
        <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m8 7-4 4 4 4" />
            <path d="M4 11h9a6 6 0 0 1 6 6v1" />
        </svg>
    );
}

function UndoButton({ disabled, onClick }) {
    return (
        <button type="button" disabled={disabled} onClick={onClick} className="flex h-8 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-zinc-900 px-2.5 text-[11px] font-bold text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-30" aria-label="Undo last call" title="Undo last call">
            <UndoIcon />
            <span>Undo</span>
        </button>
    );
}

function ToolHeader() {
    return (
        <header className="mb-5">
            <Link href="/tools" className="text-xs text-zinc-500 transition-colors hover:text-white">Tools</Link>
            <h1 className="mt-1 text-xl font-semibold text-amber-400 sm:text-2xl">Captain&apos;s Draft</h1>
            <p className="mt-1 text-sm text-zinc-400">Choose teams and captains, toss for first call, then pick alternately.</p>
        </header>
    );
}

function StepProgress({ activeStep }) {
    const activeIndex = steps.indexOf(activeStep);
    return (
        <ol className="mb-6 grid grid-cols-5 gap-1" aria-label="Draft progress">
            {stepLabels.map((label, index) => (
                <li className="min-w-0" key={label}>
                    <div className={`h-1 rounded-full ${index <= activeIndex ? "bg-amber-400" : "bg-white/10"}`} />
                    <span className={`mt-1 block truncate text-center text-[9px] sm:text-[11px] ${index === activeIndex ? "font-bold text-amber-300" : "text-zinc-600"}`}>{label}</span>
                </li>
            ))}
        </ol>
    );
}

function ShieldBadge({ playerId, className = "w-20", selected = false, disabled = false, captain = false, onClick, label }) {
    const player = playersById.get(playerId);
    const content = (
        <div className={`relative aspect-[2/2.7] ${className}`}>
            <img src={fifaShield} alt="" className="absolute inset-0 size-full object-contain" aria-hidden="true" />
            <div className="absolute overflow-hidden" style={{ top: "5%", left: "7%", width: "85%", height: "72%", ...portraitMask }}>
                <SafeImage src={player?.image} fallbackSrc={userImage} alt="" className="size-full object-cover object-top" />
            </div>
            <div className="absolute inset-x-[10%] bottom-[11%] flex justify-center">
                <span className="w-full truncate text-center font-ddin text-[clamp(7px,1.8vw,12px)] font-bold uppercase tracking-wide text-[#1A1A1A]">{player?.name.split(" ")[0]}</span>
            </div>
            {captain && <span className="absolute right-[2%] top-[3%] flex size-5 items-center justify-center rounded-full bg-amber-300 text-[9px] font-black text-zinc-950 shadow">C</span>}
            {selected && <span className="absolute bottom-[3%] left-1/2 flex size-4 -translate-x-1/2 items-center justify-center rounded-full bg-emerald-400 text-[9px] font-black text-emerald-950">✓</span>}
        </div>
    );

    if (!onClick) return <div className="flex justify-center">{content}</div>;
    return (
        <button type="button" onClick={onClick} disabled={disabled} className={`flex justify-center rounded-xl transition focus-visible:outline-2 focus-visible:outline-amber-400 ${selected ? "bg-white/5" : "hover:bg-white/5"} disabled:cursor-not-allowed disabled:opacity-35`} aria-label={label ?? player?.name} aria-pressed={selected}>
            {content}
        </button>
    );
}

function RosterList({ roster }) {
    return (
        <ol className="mt-4 grid grid-cols-4 gap-1 sm:grid-cols-6 md:grid-cols-8">
            {roster.map((playerId) => (
                <li key={playerId}><ShieldBadge playerId={playerId} className="w-full" /></li>
            ))}
        </ol>
    );
}

function PlayersStep({ paste, setPaste, roster, parsePaste, message, continueToCaptains }) {
    return (
        <section>
            <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-4 sm:p-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-400">Step 1</p>
                <h2 className="mt-1 text-lg font-bold text-white">Paste the 22-player list</h2>
                <p className="mt-1 text-sm text-zinc-400">Use one name per line. Numbered WhatsApp lists are supported.</p>
                <textarea
                    autoFocus={!roster.length}
                    className="mt-4 min-h-52 w-full resize-y rounded-xl border border-white/10 bg-zinc-950 p-3 text-sm text-zinc-100 outline-none placeholder:text-zinc-700 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20"
                    value={paste}
                    onChange={(event) => setPaste(event.target.value)}
                    placeholder={'1. Ashkar\n2. Sulaiman\n3. Miqu'}
                />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <p className={`text-sm ${roster.length === 22 ? "text-emerald-300" : "text-zinc-400"}`} aria-live="polite">{message || `${roster.length}/22 players matched`}</p>
                    <button type="button" onClick={parsePaste} className="h-10 rounded-xl border border-white/10 bg-zinc-800 px-4 text-xs font-bold text-zinc-200 transition-colors hover:bg-zinc-700">Match names</button>
                </div>
            </div>
            <button type="button" disabled={roster.length !== 22} onClick={continueToCaptains} className="mt-5 h-12 w-full rounded-xl bg-amber-400 text-sm font-black text-zinc-950 transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-35">Continue with 22 players</button>
            {roster.length > 0 && <RosterList roster={roster} />}
        </section>
    );
}

function CaptainCard({ playerId, teamIndex, teamIds, active = false, onSelect }) {
    const player = playersById.get(playerId);
    const team = getDraftTeams(teamIds)[teamIndex];
    const style = teamStyles[teamIndex];
    return (
        <article className={`relative overflow-hidden rounded-2xl border p-4 text-center ${active ? `${style.border} ${style.background} ring-2 ring-white/15` : "border-white/10 bg-zinc-900/60"}`}>
            <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${style.accent}`}>{team?.name}</span>
            {player ? (
                <>
                    <div className="mx-auto mt-2 w-fit"><ShieldBadge playerId={playerId} className="w-24 sm:w-28" captain /></div>
                </>
            ) : <div className="mx-auto mt-3 flex size-24 items-center justify-center rounded-full border border-dashed border-white/20 text-3xl text-zinc-700">?</div>}
            {onSelect && <button type="button" onClick={onSelect} className="absolute inset-0 z-10 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-amber-400" aria-label={`Choose captain for ${team?.name}`} aria-pressed={active} />}
        </article>
    );
}

function CaptainRoster({ roster, captains, activeTeamIndex, selectCaptain }) {
    return (
        <div className="mt-4 grid grid-cols-4 gap-1 sm:grid-cols-6 md:grid-cols-8">
            {roster.map((playerId) => {
                const selectedTeamIndex = captains.indexOf(playerId);
                const selected = selectedTeamIndex !== -1;
                const selectedForActiveTeam = selectedTeamIndex === activeTeamIndex;
                return (
                    <ShieldBadge
                        playerId={playerId}
                        className="w-full"
                        onClick={() => selectCaptain(activeTeamIndex, playerId)}
                        disabled={selected && !selectedForActiveTeam}
                        selected={selectedForActiveTeam}
                        captain={selected}
                        label={`${selectedForActiveTeam ? "Selected" : "Select"} ${playersById.get(playerId)?.name} as captain`}
                        key={playerId}
                    />
                );
            })}
        </div>
    );
}

function CaptainsStep({ roster, captains, teamIds, setTeamId, selectCaptain, goBack, continueToToss }) {
    const [activeTeamIndex, setActiveTeamIndex] = useState(() => captains[0] ? 1 : 0);
    const draftTeams = getDraftTeams(teamIds);
    return (
        <section>
            <button type="button" onClick={goBack} className="mb-4 flex items-center gap-1 text-sm text-zinc-500 transition-colors hover:text-white"><BackIcon /> Edit player list</button>
            <div className="text-center">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-400">Step 2</p>
                <h2 className="mt-1 text-xl font-black text-white">Select teams and captains</h2>
                <p className="mt-1 text-sm text-zinc-400">Choose the two teams, then select one captain for each.</p>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2">
                {teamIds.map((teamId, teamIndex) => (
                    <label className="min-w-0 space-y-1" key={`team-${teamIndex}`}>
                        <span className="block text-[10px] font-semibold uppercase tracking-wide text-zinc-500">Team {teamIndex === 0 ? "A" : "B"}</span>
                        <span className="flex items-center gap-2 rounded-md border border-white/10 bg-zinc-950 px-2 focus-within:border-amber-400">
                            <SafeImage src={draftTeams[teamIndex]?.logo} alt="" className="size-8 shrink-0 object-contain" />
                            <select
                                className="min-w-0 flex-1 bg-transparent py-2 text-xs text-zinc-200 outline-none sm:text-sm"
                                value={teamId}
                                onChange={(event) => setTeamId(teamIndex, Number(event.target.value))}
                                aria-label={`Team ${teamIndex === 0 ? "A" : "B"}`}
                            >
                                {data.teams.map((team) => <option value={team.id} disabled={team.id === teamIds[1 - teamIndex]} key={team.id}>{team.name}</option>)}
                            </select>
                        </span>
                    </label>
                ))}
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
                <CaptainCard playerId={captains[0]} teamIndex={0} teamIds={teamIds} active={activeTeamIndex === 0} onSelect={() => setActiveTeamIndex(0)} />
                <CaptainCard playerId={captains[1]} teamIndex={1} teamIds={teamIds} active={activeTeamIndex === 1} onSelect={() => setActiveTeamIndex(1)} />
            </div>
            <p className={`mt-4 text-center text-xs font-bold ${teamStyles[activeTeamIndex].accent}`}>Selecting captain for {draftTeams[activeTeamIndex]?.name}</p>
            <CaptainRoster roster={roster} captains={captains} activeTeamIndex={activeTeamIndex} selectCaptain={(teamIndex, playerId) => { selectCaptain(teamIndex, playerId); if (teamIndex === 0 && !captains[1]) setActiveTeamIndex(1); }} />
            <button type="button" disabled={!captains.every(Boolean)} onClick={continueToToss} className="mt-5 h-12 w-full rounded-xl bg-amber-400 text-sm font-black text-zinc-950 transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-35">Confirm teams and captains</button>
        </section>
    );
}

function TossStep({ captains, teamIds, tossWinner, runToss, goBack, continueToDraft }) {
    const winner = tossWinner === null ? null : playersById.get(captains[tossWinner]);
    return (
        <section>
            <button type="button" onClick={goBack} className="mb-4 flex items-center gap-1 text-sm text-zinc-500 transition-colors hover:text-white"><BackIcon /> Edit teams and captains</button>
            <div className="text-center">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-400">Step 3</p>
                <h2 className="mt-1 text-xl font-black text-white">Toss for the first call</h2>
                <p className="mt-1 text-sm text-zinc-400">The winner calls first, then the captains alternate.</p>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
                <CaptainCard playerId={captains[0]} teamIndex={0} teamIds={teamIds} />
                <CaptainCard playerId={captains[1]} teamIndex={1} teamIds={teamIds} />
            </div>
            {winner && (
                <div className={`mt-4 rounded-2xl border p-4 text-center ${teamStyles[tossWinner].border} ${teamStyles[tossWinner].background}`} role="status">
                    <p className={`text-xs font-bold uppercase tracking-widest ${teamStyles[tossWinner].accent}`}>Toss winner</p>
                    <p className="mt-1 text-xl font-black text-white">{winner.name} calls first</p>
                </div>
            )}
            <button type="button" onClick={runToss} className="mt-4 h-12 w-full rounded-xl border border-amber-400/40 bg-amber-400/10 text-sm font-black text-amber-300 transition-colors hover:bg-amber-400/20">{winner ? "Toss again" : "Run the toss"}</button>
            <button type="button" disabled={!winner} onClick={continueToDraft} className="mt-3 h-12 w-full rounded-xl bg-amber-400 text-sm font-black text-zinc-950 transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-35">Start player calling</button>
        </section>
    );
}

function AvailablePlayer({ playerId, captainName, onPick }) {
    const player = playersById.get(playerId);
    return <ShieldBadge playerId={playerId} className="w-full" onClick={() => onPick(playerId)} label={`${captainName} calls ${player?.name}`} />;
}

function TeamDraftPanel({ teamIndex, teamIds, playerIds, active }) {
    const team = getDraftTeams(teamIds)[teamIndex];
    return (
        <aside className={`flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border ${active ? "border-amber-400/60 bg-amber-400/10" : "border-white/10 bg-zinc-950/60"}`} aria-label={`${team?.name} selections`}>
            <header className="flex h-16 shrink-0 items-center justify-center gap-1 border-b border-white/10 px-1 sm:h-20 sm:gap-2">
                <SafeImage src={team?.logo} alt={team?.name ?? "Team"} className="size-7 shrink-0 object-contain sm:size-9" />
                <ShieldBadge playerId={playerIds[0]} className="w-9 sm:w-11" />
            </header>
            <ol className="min-h-0 flex-1 space-y-0.5 overflow-y-auto py-1">
                {playerIds.slice(1).map((playerId) => (
                    <li key={playerId}><ShieldBadge playerId={playerId} className="w-10 sm:w-12" /></li>
                ))}
            </ol>
        </aside>
    );
}

function DraftStep({ roster, captains, teamIds, tossWinner, picks, pickPlayer, undoPick, goBack, headerCollapsed }) {
    const teamRosters = buildTeamRosters(captains, picks, tossWinner);
    const activeTeamIndex = (tossWinner + picks.length) % 2;
    const captain = playersById.get(captains[activeTeamIndex]);
    const unavailable = new Set([...captains, ...picks]);
    const available = roster.filter((id) => !unavailable.has(id));
    return (
        <section className={`flex min-h-[36rem] flex-col ${headerCollapsed ? "h-[calc(100dvh-6rem)]" : "h-[calc(100dvh-14rem)]"}`}>
            {!headerCollapsed && (
                <div className="mb-2 flex shrink-0 items-center justify-between gap-2">
                    <button type="button" onClick={goBack} className="flex items-center gap-1 text-xs text-zinc-500 transition-colors hover:text-white"><BackIcon /> Back to toss</button>
                    <UndoButton disabled={!picks.length} onClick={undoPick} />
                </div>
            )}
            <div className="grid min-h-0 flex-1 grid-cols-[minmax(68px,0.8fr)_minmax(158px,2fr)_minmax(68px,0.8fr)] gap-1.5 sm:grid-cols-[minmax(110px,0.8fr)_minmax(280px,2fr)_minmax(110px,0.8fr)] sm:gap-3">
                <TeamDraftPanel teamIndex={0} teamIds={teamIds} playerIds={teamRosters[0]} active={activeTeamIndex === 0} />
                <section className="long-dashed-border flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl bg-zinc-950/60">
                    <div className="min-h-0 flex-1 overflow-y-auto">
                        <header className="sticky top-0 z-20 flex h-10 items-center justify-between border-b border-white/10 bg-zinc-900/95 px-2 backdrop-blur sm:px-3">
                            <h2 className="truncate text-xs font-black uppercase tracking-wide text-zinc-200">Available players</h2>
                            <span className="shrink-0 text-[10px] text-zinc-500">{available.length}</span>
                        </header>
                        <div className="grid grid-cols-3 gap-1 p-1.5 sm:gap-2 sm:p-2">
                            {available.map((playerId) => <AvailablePlayer playerId={playerId} captainName={captain?.name} onPick={pickPlayer} key={playerId} />)}
                        </div>
                    </div>
                </section>
                <TeamDraftPanel teamIndex={1} teamIds={teamIds} playerIds={teamRosters[1]} active={activeTeamIndex === 1} />
            </div>
        </section>
    );
}

function FinalTeam({ teamIndex, playerIds, teamIds }) {
    const style = teamStyles[teamIndex];
    const team = getDraftTeams(teamIds)[teamIndex];
    return (
        <article className={`rounded-2xl border p-4 ${style.border} ${style.background}`}>
            <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                <SafeImage src={team?.logo} alt="" className="size-12 object-contain" />
                <h3 className={`min-w-0 flex-1 truncate text-lg font-black ${style.accent}`}>{team?.name}</h3>
                <ShieldBadge playerId={playerIds[0]} className="w-12" captain />
            </div>
            <ol className="mt-3 grid grid-cols-5 gap-1">
                {playerIds.slice(1).map((playerId) => <li key={playerId}><ShieldBadge playerId={playerId} className="w-full" /></li>)}
            </ol>
        </article>
    );
}

function CompleteStep({ teamRosters, teamIds, copy, message, editLastPick, startOver }) {
    const lineupCreatorHref = getLineupCreatorHref(teamRosters, teamIds);
    return (
        <section>
            <div className="rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-4 text-center">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-300">Draft complete</p>
                <h2 className="mt-1 text-xl font-black text-white">Both teams have 11 players</h2>
            </div>
            <Link href={lineupCreatorHref} className="mt-4 flex h-12 w-full items-center justify-center rounded-xl bg-amber-400 text-sm font-black text-zinc-950 transition-colors hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-amber-300">
                View in lineup editor
            </Link>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <FinalTeam teamIndex={0} playerIds={teamRosters[0]} teamIds={teamIds} />
                <FinalTeam teamIndex={1} playerIds={teamRosters[1]} teamIds={teamIds} />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
                <button type="button" onClick={editLastPick} className="h-11 rounded-xl border border-white/10 bg-zinc-900 text-xs font-bold text-zinc-300 transition-colors hover:bg-zinc-800">Undo last call</button>
                <button type="button" onClick={copy} className="h-11 rounded-xl bg-amber-400 text-xs font-black text-zinc-950 transition-colors hover:bg-amber-300">Copy teams</button>
            </div>
            <button type="button" onClick={startOver} className="mt-3 h-11 w-full rounded-xl border border-white/10 text-xs font-bold text-zinc-500 transition-colors hover:bg-white/5 hover:text-white">Start a new draft</button>
            <p className="mt-3 min-h-5 text-center text-sm text-zinc-400" aria-live="polite">{message}</p>
        </section>
    );
}

export function CaptainsDraft() {
    const [searchParams] = useSearchParams();
    const initial = useMemo(() => readDraftState(searchParams), []);
    const [step, setStep] = useState(initial.step);
    const [roster, setRoster] = useState(initial.roster);
    const [captains, setCaptains] = useState(initial.captains);
    const [teamIds, setTeamIds] = useState(initial.teamIds);
    const [tossWinner, setTossWinner] = useState(initial.tossWinner);
    const [picks, setPicks] = useState(initial.picks);
    const [paste, setPaste] = useState(() => initial.roster.map((id, index) => `${index + 1}. ${playersById.get(id)?.name}`).join("\n"));
    const [message, setMessage] = useState("");
    const [headerCollapsed, setHeaderCollapsed] = useState(initial.step === "draft");
    const teamRosters = useMemo(() => buildTeamRosters(captains, picks, tossWinner), [captains, picks, tossWinner]);
    const draftHeaderHidden = step === "draft" && headerCollapsed;

    useEffect(() => {
        const params = new URLSearchParams();
        params.set("step", step);
        params.set("teamAId", String(teamIds[0]));
        params.set("teamBId", String(teamIds[1]));
        if (roster.length) params.set("players", roster.join(","));
        if (captains.some(Boolean)) params.set("captains", captains.map((id) => id ?? "").join(","));
        if (tossWinner !== null) params.set("first", String(tossWinner));
        if (picks.length) params.set("picks", picks.join(","));
        window.history.replaceState(window.history.state, "", `${window.location.pathname}?${params.toString()}`);
    }, [step, roster, captains, teamIds, tossWinner, picks]);

    const parsePaste = () => {
        const matched = [];
        const missing = [];
        const duplicates = [];
        paste.split("\n").map((line) => line.trim()).filter(Boolean).forEach((line) => {
            const player = findBestPlayerMatch(line, visiblePlayers);
            if (!player) {
                missing.push(normalizePastedName(line) || line);
            } else if (matched.includes(player.id)) {
                duplicates.push(player.name);
            } else {
                matched.push(player.id);
            }
        });
        setRoster(matched);
        setCaptains([null, null]);
        setTossWinner(null);
        setPicks([]);
        const details = [missing.length ? `Not found: ${missing.join(", ")}.` : "", duplicates.length ? `Duplicates: ${duplicates.join(", ")}.` : ""].filter(Boolean).join(" ");
        setMessage(`${matched.length}/22 players matched.${details ? ` ${details}` : ""}`);
    };

    const setTeamId = (teamIndex, nextTeamId) => {
        setTeamIds((current) => current.map((teamId, index) => {
            if (index === teamIndex) return nextTeamId;
            return teamId === nextTeamId ? current[teamIndex] : teamId;
        }));
        setTossWinner(null);
        setPicks([]);
    };

    const selectCaptain = (teamIndex, playerId) => {
        setCaptains((current) => current.map((captainId, index) => index === teamIndex ? playerId : captainId));
        setTossWinner(null);
        setPicks([]);
    };

    const pickPlayer = (playerId) => {
        if (picks.includes(playerId) || captains.includes(playerId) || picks.length >= 20) return;
        const nextPicks = [...picks, playerId];
        setPicks(nextPicks);
        if (nextPicks.length === 20) setStep("complete");
    };

    const copyTeams = async () => {
        const copied = await copyToClipboard(getDraftText(teamRosters, teamIds));
        setMessage(copied ? "Teams copied to the clipboard." : "Clipboard access is unavailable in this browser.");
    };

    const startOver = () => {
        setStep("players");
        setRoster([]);
        setCaptains([null, null]);
        setTeamIds(defaultTeamIds);
        setTossWinner(null);
        setPicks([]);
        setPaste("");
        setMessage("");
    };

    return (
        <PageLayout>
            <section className={`mx-auto w-full ${step === "draft" ? "max-w-6xl" : "max-w-3xl"} ${draftHeaderHidden ? "-mt-3" : ""}`}>
                {step === "draft" ? (
                    draftHeaderHidden ? (
                        <div className="mb-2 flex justify-end gap-2">
                            <UndoButton disabled={!picks.length} onClick={() => setPicks((current) => current.slice(0, -1))} />
                            <DetailsButton expanded={false} onClick={() => setHeaderCollapsed(false)} />
                        </div>
                    ) : (
                        <>
                            <div className="flex items-start justify-between gap-3">
                                <ToolHeader />
                                <div className="mt-5"><DetailsButton expanded onClick={() => setHeaderCollapsed(true)} /></div>
                            </div>
                            <StepProgress activeStep={step} />
                        </>
                    )
                ) : (
                    <>
                        <ToolHeader />
                        <StepProgress activeStep={step} />
                    </>
                )}
                {step === "players" && <PlayersStep paste={paste} setPaste={setPaste} roster={roster} parsePaste={parsePaste} message={message} continueToCaptains={() => { setMessage(""); setStep("captains"); }} />}
                {step === "captains" && <CaptainsStep roster={roster} captains={captains} teamIds={teamIds} setTeamId={setTeamId} selectCaptain={selectCaptain} goBack={() => setStep("players")} continueToToss={() => setStep("toss")} />}
                {step === "toss" && <TossStep captains={captains} teamIds={teamIds} tossWinner={tossWinner} runToss={() => { setTossWinner(randomIndex(2)); setPicks([]); }} goBack={() => setStep("captains")} continueToDraft={() => { setHeaderCollapsed(true); setStep("draft"); }} />}
                {step === "draft" && <DraftStep roster={roster} captains={captains} teamIds={teamIds} tossWinner={tossWinner} picks={picks} pickPlayer={pickPlayer} undoPick={() => setPicks((current) => current.slice(0, -1))} goBack={() => { setHeaderCollapsed(false); setStep("toss"); }} headerCollapsed={headerCollapsed} />}
                {step === "complete" && <CompleteStep teamRosters={teamRosters} teamIds={teamIds} copy={copyTeams} message={message} editLastPick={() => { setPicks((current) => current.slice(0, -1)); setStep("draft"); }} startOver={startOver} />}
            </section>
        </PageLayout>
    );
}
