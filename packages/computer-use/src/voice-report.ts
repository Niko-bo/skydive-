/**
 * Skydive local addition: spoken progress reports.
 *
 * When the "语音汇报" switch (and the voice master switch) is on, the model can call
 * `sky_voice_report` with a short conversational line. The host sends that line to the
 * existing local TTS queue; the ordinary written reply is unaffected and is no longer
 * read aloud sentence-by-sentence in this mode.
 */
import type { Context } from '@deepseek-ai/cordis'
import { defineTool } from '@deepseek-ai/dsh-tools'

export const VOICE_REPORT_SERVICE = 'skydiveVoiceReport'
export const VOICE_REPORT_TOOL_NAME = 'sky_voice_report'

interface VoiceReportOutcome {
  readonly spoken: boolean
  readonly enabled: boolean
  readonly message: string
}

interface VoiceReportService {
  enabled(): boolean
  report(text: string): VoiceReportOutcome
}

const REPORT_PROMPT = `## Skydive 语音汇报（已开启）
用户打开了“语音汇报”开关。你的**文字回复**仍按正常方式写完整；另外请在关键节点调用 \`sky_voice_report\`，用一两句自然口语把此刻正在做什么、发现了什么或接下来准备怎么做，像面对面聊天一样直接说给用户听。
- 在任务开场、重要进展/转折、较长操作前、以及收尾时各报一次；简单任务 2–3 次即可，不要每执行一个工具就报。
- 口语、简短、有自己的话：可以说“我先看一下界面……”“好了，已经……”“接下来我准备……”。不要照念正文，不要念路径、URL、代码或长清单。
- 语音汇报是独立于文字输出的另一条通道，不要把“我已经语音汇报”写进正文。只有工具回执 spoken:true 才算说出来了；spoken:false 时继续正常工作，不要反复重试。
- 用用户正在使用的语言汇报。`

export function registerVoiceReport(ctx: Context): void {
  ctx.systemPrompt.section({
    name: 'tool:skydive-voice-report',
    order: 1751,
    text: () => {
      const service = ctx.get(VOICE_REPORT_SERVICE) as VoiceReportService | undefined
      return service !== undefined && typeof service.enabled === 'function' && service.enabled() ? REPORT_PROMPT : ''
    },
  })

  ctx.tools.register(defineTool({
    name: VOICE_REPORT_TOOL_NAME,
    description:
      'Speak a short, conversational progress update to the user through Skydive’s voice output. '
      + 'Use ONLY when the user has switched on Skydive’s 语音汇报 (voice report) setting. '
      + 'This is a separate spoken channel from the written reply: give 1–3 natural spoken sentences about what you are doing, what you found, or what comes next, in the user’s language. '
      + 'Do not read the written answer aloud, do not include paths/code/long lists, and do not call it after every tiny step. '
      + 'Returns spoken:true only when the line was accepted by the voice queue.',
    parameters: {
      text: {
        type: 'string',
        required: true,
        description: 'The natural spoken progress report, 1–3 short sentences in the user’s language. Not the written reply.',
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          spoken: { type: 'boolean', required: true },
          enabled: { type: 'boolean', required: true },
          message: { type: 'string', required: true },
        },
      },
      render: (_args, value) => [{ type: 'text', text: value.message }],
    },
    isConcurrencySafe: () => true,
    presentCall: args => ({ card: 'generic', title: 'Skydive 语音汇报', kind: 'execute', rawInput: args }),
    async execute(args) {
      const service = ctx.get(VOICE_REPORT_SERVICE) as VoiceReportService | undefined
      if (service === undefined || typeof service.report !== 'function') {
        return { spoken: false, enabled: false, message: 'Skydive 语音汇报服务未就绪：没有读出这段汇报。' }
      }
      try {
        const outcome = service.report(typeof args.text === 'string' ? args.text : '')
        return {
          spoken: outcome.spoken === true,
          enabled: outcome.enabled === true,
          message: typeof outcome.message === 'string' && outcome.message !== ''
            ? outcome.message
            : outcome.spoken === true ? '已通过语音向用户口头汇报。' : '语音汇报没有读出来。',
        }
      } catch (error) {
        return {
          spoken: false,
          enabled: true,
          message: `语音汇报失败：${error instanceof Error ? error.message : String(error)}`,
        }
      }
    },
  }))
}
