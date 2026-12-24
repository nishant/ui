import{n as e,t}from"./approval-Bqi7OhHu.js";import{t as n}from"./primitives-DhE4Et6y.js";import{n as r}from"./display-ZTwdyhQB.js";import{o as i}from"./index-C-hdNWBo.js";var a=i(),o=`Send the weekly report to the team.`,s=[`Goes to 4 people on the team list.`,`Attaches the report for the week ending Friday.`],c=[{label:`Action`,value:`Send report`},{label:`Asked by`,value:`Laptop`}],l=`Archive every finished project from last year, move their files to the archive folder, turn off their reminders, remove them from the dashboard and send a short note to everyone who was on one of them, so they know where the files went and who to ask if something is missing later on.`,u=Array.from({length:10},(e,t)=>`Project ${t+1}: move 12 files, turn off 3 reminders and tell 2 people.`),d=17e11,f=()=>d;function p({status:r=`ready`,side:i=`auto`,countdown:d=!0,passkey:p=!1,long:m=!1}){return(0,a.jsx)(t,{open:!0,onOpenChange:()=>void 0,summary:m?l:o,details:m?u:s,facts:c,badges:p?(0,a.jsx)(n,{tone:`accent`,children:`Needs your passkey`}):void 0,expiresAt:d?1700000272e3:void 0,now:f,status:r,side:i,notice:p&&r!==`expired`?(0,a.jsx)(e,{variant:`inline`,state:r===`busy`?`waiting`:`idle`,description:`Approving this needs your passkey too.`}):void 0,onApprove:()=>void 0,onDeny:()=>void 0})}var m={id:`approval-sheet`,name:`ApprovalSheet`,exports:[`ApprovalSheet`],summary:`The sheet that asks the owner to approve one action: what will happen, who asked, a countdown to expiry, an optional passkey prompt, then Deny and Approve. A bottom sheet under 768px and a right panel from 768px; it cannot be closed while a decision is running.`,importLine:`import { ApprovalSheet } from '@nish/ui';`,controls:[{key:`status`,label:`Status`,type:`select`,options:[`ready`,`busy`,`expired`,`done`]},{key:`side`,label:`Side`,type:`select`,options:[`auto`,`right`,`bottom`]},{key:`passkey`,label:`Passkey notice`,type:`boolean`},{key:`countdown`,label:`Countdown`,type:`boolean`}],initial:{status:`ready`,side:`auto`,passkey:!1,countdown:!0},render:e=>(0,a.jsx)(p,{status:e.status,side:e.side,passkey:!!e.passkey,countdown:!!e.countdown}),code:e=>[`<ApprovalSheet`,`  open={open}`,`  onOpenChange={setOpen}`,`  summary="Send the weekly report to the team."`,`  details={["Goes to 4 people on the team list."]}`,`  facts={[{ label: "Asked by", value: "Laptop" }]}`,...e.passkey?[`  badges={<Badge tone="accent">Needs your passkey</Badge>}`]:[],...e.countdown?[`  expiresAt={request.expiresAt}`]:[],...e.status===`ready`?[]:[`  status="${e.status}"`],...e.side===`auto`?[]:[`  side="${e.side}"`],...e.passkey?[`  notice={<PasskeyPrompt variant="inline" state={passkeyState} />}`]:[],`  onApprove={approve}`,`  onDeny={deny}`,`/>`].join(`
`),framed:{height:560},stories:[{id:`ready`,name:`Ready (confirm)`,render:()=>(0,a.jsx)(p,{})},{id:`busy`,name:`Busy`,note:`Buttons are disabled, Approve shows a spinner, and Escape, the scrim and the close button do nothing.`,render:()=>(0,a.jsx)(p,{status:`busy`})},{id:`expired`,name:`Expired`,note:`Approve goes away and Deny becomes Close.`,render:()=>(0,a.jsx)(p,{status:`expired`})},{id:`passkey`,name:`With a passkey notice`,render:()=>(0,a.jsx)(p,{passkey:!0})},{id:`notice`,name:`With a Callout notice`,render:()=>(0,a.jsx)(t,{open:!0,onOpenChange:()=>void 0,summary:o,facts:c,notice:(0,a.jsx)(r,{tone:`info`,children:`Your browser may ask for a permission. Allow it.`}),error:`The check did not finish. Try again.`,approveLabel:`Try again`,onApprove:()=>void 0,onDeny:()=>void 0})},{id:`long`,name:`Long summary and details`,note:`Text wraps and the body scrolls; the buttons stay at the bottom.`,render:()=>(0,a.jsx)(p,{long:!0})},{id:`right`,name:`Right panel`,render:()=>(0,a.jsx)(p,{side:`right`})},{id:`bottom`,name:`Bottom sheet`,render:()=>(0,a.jsx)(p,{side:`bottom`,passkey:!0})}],usage:`import { useState } from 'react';
import { ApprovalSheet, toast } from '@nish/ui';

export function ApproveRequest({ request, onClose }) {
  const [status, setStatus] = useState('ready');
  const approve = async () => {
    setStatus('busy');
    const res = await decide(request.id, { approve: true });
    setStatus('ready');
    if (res.ok) {
      toast.success(request.title);
      onClose();
    }
  };
  return (
    <ApprovalSheet
      open
      onOpenChange={(open) => !open && onClose()}
      summary={request.summary}
      details={request.details}
      facts={[{ label: 'Asked by', value: request.askedBy }]}
      expiresAt={request.expiresAt}
      status={status}
      onExpire={() => setStatus('expired')}
      onApprove={approve}
      onDeny={() => decide(request.id, { approve: false }).then(onClose)}
    />
  );
}`,guidelines:[`The summary, details and facts come from the server, never from the request the client sent: the owner approves what will actually run.`,`Set status="busy" while a decision is in flight. The sheet cannot be closed then, and the Approve button keeps focus while it shows a spinner.`,`Pass expiresAt (epoch ms) to show "Expires in m:ss". At zero the sheet switches to the expired state on its own and calls onExpire once.`,`Put a PasskeyPrompt variant="inline" or a Callout in notice when approving needs more than a tap; put a failure in error, which is announced.`,`side="auto" is a bottom sheet with full-width buttons under 768px and a 448px right panel from 768px. There is no HTML tab: like Drawer it is an overlay with no custom element.`],api:{functions:[`approvalCountdown`,`approvalSide`,`approvalState`],interfaces:[`ApprovalFact`]}};export{m as approvalSheet};