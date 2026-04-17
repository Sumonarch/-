<template>
  <div>
    <a-spin :spinning="loading">
      <a-card title="对接堆垛机设置（Modbus / 业务开关）" :bordered="false">
        <a-form layout="vertical" class="settings-form">
          <a-row :gutter="16">
            <a-col :md="8" :sm="24">
              <a-form-item label="启用 Modbus">
                <a-switch v-model="form.modbus.enabled" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="审核后自动下发堆垛">
                <a-switch v-model="form.modbus.dispatchOnAudit" />
              </a-form-item>
            </a-col>
          </a-row>
          <a-row :gutter="16">
            <a-col :md="8" :sm="24">
              <a-form-item label="PLC / 网关 IP">
                <a-input v-model="form.modbus.host" placeholder="如 192.168.3.201" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="端口">
                <a-input-number v-model="form.modbus.port" :min="1" :max="65535" style="width: 100%" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="从站号 SlaveId">
                <a-input-number v-model="form.modbus.slaveId" :min="0" :max="255" style="width: 100%" />
              </a-form-item>
            </a-col>
          </a-row>
          <a-row :gutter="16">
            <a-col :md="8" :sm="24">
              <a-form-item label="寄存器地址偏移 AddressOffset">
                <a-input-number v-model="form.modbus.addressOffset" :min="0" :max="65535" style="width: 100%" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="连接超时 ms">
                <a-input-number v-model="form.modbus.connectTimeoutMs" :min="500" style="width: 100%" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="读写超时 ms">
                <a-input-number v-model="form.modbus.readWriteTimeoutMs" :min="500" style="width: 100%" />
              </a-form-item>
            </a-col>
          </a-row>
          <a-row :gutter="16">
            <a-col :md="8" :sm="24">
              <a-form-item label="入库默认接驳线（1 左 / 2 右）">
                <a-input-number v-model="form.modbus.inboundConveyorLineId" :min="1" :max="2" style="width: 100%" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="出库默认接驳线">
                <a-input-number v-model="form.modbus.outboundConveyorLineId" :min="1" :max="2" style="width: 100%" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="货叉位移（1 单伸 / 2 双伸）">
                <a-input-number v-model="form.modbus.defaultForkStroke" :min="1" :max="2" style="width: 100%" />
              </a-form-item>
            </a-col>
          </a-row>
        </a-form>
      </a-card>

      <a-card title="消息队列策略设置（Scheduler）" :bordered="false" style="margin-top: 16px">
        <a-form layout="vertical" class="settings-form">
          <a-row :gutter="16">
            <a-col :md="8" :sm="24">
              <a-form-item label="设备键 DefaultDeviceId">
                <a-input v-model="form.scheduler.defaultDeviceId" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="顺序任务后台轮询间隔 ms" extra="有未完成的顺序下发时，后台 Pulse PLC 的间隔；0 关闭后台轮询">
                <a-input-number v-model="form.scheduler.continuousGroupPollIntervalMs" :min="0" style="width: 100%" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="消息队列轮询间隔 ms">
                <a-input-number v-model="form.scheduler.messageQueuePollIntervalMs" :min="100" style="width: 100%" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item
                label="等待上一顺序批次释放超时 秒"
                extra="队列已「执行中」但设备上仍有上一顺序批次占用时最长等待；超时则本条失败（60～7200）"
              >
                <a-input-number
                  v-model="form.scheduler.messageQueueWaitPriorActiveGroupClearTimeoutSeconds"
                  :min="60"
                  :max="7200"
                  style="width: 100%"
                />
              </a-form-item>
            </a-col>
          </a-row>
          <a-row :gutter="16">
            <a-col :md="8" :sm="24">
              <a-form-item label="启用智能排序">
                <a-switch v-model="form.scheduler.messageQueueStrategyEnabled" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="库容统计仅堆垛映射库位">
                <a-switch v-model="form.scheduler.messageQueueOccupancyOnlyStackerMappedLocations" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="出库后合并入库">
                <a-switch v-model="form.scheduler.messageQueueCoupleInboundAfterOutbound" />
              </a-form-item>
            </a-col>
          </a-row>
          <a-row :gutter="16">
            <a-col :md="8" :sm="24">
              <a-form-item label="库容紧张阈值（空闲占比 ≤ 此值）">
                <a-input-number
                  v-model="form.scheduler.messageQueueOccupancyTightEmptyRatio"
                  :min="0"
                  :max="1"
                  :step="0.01"
                  style="width: 100%"
                />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="库容解除阈值（空闲占比 ≥ 此值）">
                <a-input-number
                  v-model="form.scheduler.messageQueueOccupancyReleaseEmptyRatio"
                  :min="0"
                  :max="1"
                  :step="0.01"
                  style="width: 100%"
                />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="出库优先加分">
                <a-input-number v-model="form.scheduler.messageQueueOutboundPriorityScoreBoost" :min="0" style="width: 100%" />
              </a-form-item>
            </a-col>
          </a-row>
          <a-row :gutter="16">
            <a-col :md="8" :sm="24">
              <a-form-item label="入库老化起始秒数">
                <a-input-number v-model="form.scheduler.messageQueueInboundAgingAfterSeconds" :min="0" style="width: 100%" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="入库老化每分加分">
                <a-input-number v-model="form.scheduler.messageQueueInboundAgingScorePerMinute" :min="0" style="width: 100%" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="候选条数上限">
                <a-input-number v-model="form.scheduler.messageQueueStrategyCandidateLimit" :min="5" :max="1000" style="width: 100%" />
              </a-form-item>
            </a-col>
          </a-row>
        </a-form>
      </a-card>

      <div style="margin-top: 16px">
        <a-button type="primary" :loading="saving" icon="save" @click="handleSave">保存设置</a-button>
        <a-button style="margin-left: 8px" icon="reload" @click="load">重新加载</a-button>
        <span style="margin-left: 16px; color: rgba(0,0,0,.45)">
          保存后即时生效；启用 Modbus 时会自动按新参数重连。若仍失败，请到「堆垛机任务」页手动「重新对接堆垛机」。
        </span>
      </div>
    </a-spin>
  </div>
</template>

<script>
import { wcsStackerCraneSettingsGet, wcsStackerCraneSettingsSave } from '@/api/modular/wcs/wcsStackerCraneSettingsManage'

function emptyForm () {
  return {
    modbus: {
      host: '',
      port: 502,
      slaveId: 1,
      addressOffset: 0,
      connectTimeoutMs: 3000,
      readWriteTimeoutMs: 3000,
      enabled: true,
      dispatchOnAudit: true,
      inboundConveyorLineId: 1,
      outboundConveyorLineId: 1,
      defaultForkStroke: 1
    },
    scheduler: {
      defaultDeviceId: 'default',
      continuousGroupPollIntervalMs: 400,
      messageQueuePollIntervalMs: 400,
      messageQueueWaitPriorActiveGroupClearTimeoutSeconds: 600,
      messageQueueStrategyEnabled: true,
      messageQueueOccupancyOnlyStackerMappedLocations: true,
      messageQueueOccupancyTightEmptyRatio: 0.15,
      messageQueueOccupancyReleaseEmptyRatio: 0.22,
      messageQueueOutboundPriorityScoreBoost: 1e12,
      messageQueueInboundAgingAfterSeconds: 120,
      messageQueueInboundAgingScorePerMinute: 5e10,
      messageQueueCoupleInboundAfterOutbound: true,
      messageQueueStrategyCandidateLimit: 80
    }
  }
}

export default {
  name: 'StackerCraneSettings',
  data () {
    return {
      loading: false,
      saving: false,
      form: emptyForm()
    }
  },
  mounted () {
    this.load()
  },
  methods: {
    mapFromApi (dto) {
      const m = dto.modbus || {}
      const s = dto.scheduler || {}
      this.form = {
        modbus: {
          host: m.host || '',
          port: m.port != null ? m.port : 502,
          slaveId: m.slaveId != null ? m.slaveId : 1,
          addressOffset: m.addressOffset != null ? m.addressOffset : 0,
          connectTimeoutMs: m.connectTimeoutMs != null ? m.connectTimeoutMs : 3000,
          readWriteTimeoutMs: m.readWriteTimeoutMs != null ? m.readWriteTimeoutMs : 3000,
          enabled: !!m.enabled,
          dispatchOnAudit: !!m.dispatchOnAudit,
          inboundConveyorLineId: m.inboundConveyorLineId != null ? m.inboundConveyorLineId : 1,
          outboundConveyorLineId: m.outboundConveyorLineId != null ? m.outboundConveyorLineId : 1,
          defaultForkStroke: m.defaultForkStroke != null ? m.defaultForkStroke : 1
        },
        scheduler: {
          defaultDeviceId: s.defaultDeviceId || 'default',
          continuousGroupPollIntervalMs: s.continuousGroupPollIntervalMs != null ? s.continuousGroupPollIntervalMs : 400,
          messageQueuePollIntervalMs: s.messageQueuePollIntervalMs != null ? s.messageQueuePollIntervalMs : 400,
          messageQueueWaitPriorActiveGroupClearTimeoutSeconds:
            s.messageQueueWaitPriorActiveGroupClearTimeoutSeconds != null ? s.messageQueueWaitPriorActiveGroupClearTimeoutSeconds : 600,
          messageQueueStrategyEnabled: s.messageQueueStrategyEnabled !== false,
          messageQueueOccupancyOnlyStackerMappedLocations: s.messageQueueOccupancyOnlyStackerMappedLocations !== false,
          messageQueueOccupancyTightEmptyRatio: s.messageQueueOccupancyTightEmptyRatio != null ? s.messageQueueOccupancyTightEmptyRatio : 0.15,
          messageQueueOccupancyReleaseEmptyRatio: s.messageQueueOccupancyReleaseEmptyRatio != null ? s.messageQueueOccupancyReleaseEmptyRatio : 0.22,
          messageQueueOutboundPriorityScoreBoost: s.messageQueueOutboundPriorityScoreBoost != null ? s.messageQueueOutboundPriorityScoreBoost : 1e12,
          messageQueueInboundAgingAfterSeconds: s.messageQueueInboundAgingAfterSeconds != null ? s.messageQueueInboundAgingAfterSeconds : 120,
          messageQueueInboundAgingScorePerMinute: s.messageQueueInboundAgingScorePerMinute != null ? s.messageQueueInboundAgingScorePerMinute : 5e10,
          messageQueueCoupleInboundAfterOutbound: s.messageQueueCoupleInboundAfterOutbound !== false,
          messageQueueStrategyCandidateLimit: s.messageQueueStrategyCandidateLimit != null ? s.messageQueueStrategyCandidateLimit : 80
        }
      }
    },
    toPayload () {
      const f = this.form
      const d = emptyForm()
      const m = f.modbus || {}
      const s = f.scheduler || {}
      return {
        modbus: {
          ...d.modbus,
          ...m,
          port: m.port != null && m.port !== '' ? Number(m.port) : d.modbus.port,
          slaveId: m.slaveId != null && m.slaveId !== '' ? Number(m.slaveId) : d.modbus.slaveId,
          addressOffset: m.addressOffset != null && m.addressOffset !== '' ? Number(m.addressOffset) : d.modbus.addressOffset,
          connectTimeoutMs: m.connectTimeoutMs != null && m.connectTimeoutMs !== '' ? Number(m.connectTimeoutMs) : d.modbus.connectTimeoutMs,
          readWriteTimeoutMs: m.readWriteTimeoutMs != null && m.readWriteTimeoutMs !== '' ? Number(m.readWriteTimeoutMs) : d.modbus.readWriteTimeoutMs,
          inboundConveyorLineId: m.inboundConveyorLineId != null && m.inboundConveyorLineId !== '' ? Number(m.inboundConveyorLineId) : d.modbus.inboundConveyorLineId,
          outboundConveyorLineId: m.outboundConveyorLineId != null && m.outboundConveyorLineId !== '' ? Number(m.outboundConveyorLineId) : d.modbus.outboundConveyorLineId,
          defaultForkStroke: m.defaultForkStroke != null && m.defaultForkStroke !== '' ? Number(m.defaultForkStroke) : d.modbus.defaultForkStroke
        },
        scheduler: {
          ...d.scheduler,
          ...s,
          continuousGroupPollIntervalMs: s.continuousGroupPollIntervalMs != null && s.continuousGroupPollIntervalMs !== '' ? Number(s.continuousGroupPollIntervalMs) : d.scheduler.continuousGroupPollIntervalMs,
          messageQueuePollIntervalMs: s.messageQueuePollIntervalMs != null && s.messageQueuePollIntervalMs !== '' ? Number(s.messageQueuePollIntervalMs) : d.scheduler.messageQueuePollIntervalMs,
          messageQueueWaitPriorActiveGroupClearTimeoutSeconds:
            s.messageQueueWaitPriorActiveGroupClearTimeoutSeconds != null && s.messageQueueWaitPriorActiveGroupClearTimeoutSeconds !== ''
              ? Number(s.messageQueueWaitPriorActiveGroupClearTimeoutSeconds)
              : d.scheduler.messageQueueWaitPriorActiveGroupClearTimeoutSeconds,
          messageQueueOccupancyTightEmptyRatio: s.messageQueueOccupancyTightEmptyRatio != null && s.messageQueueOccupancyTightEmptyRatio !== '' ? Number(s.messageQueueOccupancyTightEmptyRatio) : d.scheduler.messageQueueOccupancyTightEmptyRatio,
          messageQueueOccupancyReleaseEmptyRatio: s.messageQueueOccupancyReleaseEmptyRatio != null && s.messageQueueOccupancyReleaseEmptyRatio !== '' ? Number(s.messageQueueOccupancyReleaseEmptyRatio) : d.scheduler.messageQueueOccupancyReleaseEmptyRatio,
          messageQueueOutboundPriorityScoreBoost: s.messageQueueOutboundPriorityScoreBoost != null && s.messageQueueOutboundPriorityScoreBoost !== '' ? Number(s.messageQueueOutboundPriorityScoreBoost) : d.scheduler.messageQueueOutboundPriorityScoreBoost,
          messageQueueInboundAgingAfterSeconds: s.messageQueueInboundAgingAfterSeconds != null && s.messageQueueInboundAgingAfterSeconds !== '' ? Number(s.messageQueueInboundAgingAfterSeconds) : d.scheduler.messageQueueInboundAgingAfterSeconds,
          messageQueueInboundAgingScorePerMinute: s.messageQueueInboundAgingScorePerMinute != null && s.messageQueueInboundAgingScorePerMinute !== '' ? Number(s.messageQueueInboundAgingScorePerMinute) : d.scheduler.messageQueueInboundAgingScorePerMinute,
          messageQueueStrategyCandidateLimit: s.messageQueueStrategyCandidateLimit != null && s.messageQueueStrategyCandidateLimit !== '' ? Number(s.messageQueueStrategyCandidateLimit) : d.scheduler.messageQueueStrategyCandidateLimit
        }
      }
    },
    async load () {
      this.loading = true
      try {
        const res = await wcsStackerCraneSettingsGet()
        if (res.success && res.data) {
          this.mapFromApi(res.data)
        } else {
          this.$message.warning((res && res.message) || '加载失败')
        }
      } catch (e) {
        this.$message.error((e.response && e.response.data && e.response.data.message) || e.message || '加载失败')
      } finally {
        this.loading = false
      }
    },
    async handleSave () {
      this.saving = true
      try {
        const res = await wcsStackerCraneSettingsSave(this.toPayload())
        if (res.success && res.data) {
          this.mapFromApi(res.data)
          this.$message.success('已保存')
        } else {
          this.$message.error((res && res.message) || '保存失败')
        }
      } catch (e) {
        this.$message.error((e.response && e.response.data && e.response.data.message) || e.message || '保存失败')
      } finally {
        this.saving = false
      }
    }
  }
}
</script>

<style scoped>
.settings-form .ant-form-item {
  margin-bottom: 12px;
}
</style>
