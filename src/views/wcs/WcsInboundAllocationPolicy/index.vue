<template>
  <div>
    <x-card>
      <div slot="content" class="table-page-search-wrapper">
        <a-form layout="inline">
          <a-row :gutter="48">
            <a-col :md="8" :sm="24">
              <a-form-item label="策略编码">
                <a-input v-model="queryParam.code" allow-clear placeholder="策略编码" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="名称">
                <a-input v-model="queryParam.name" allow-clear placeholder="名称" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-button type="primary" @click="$refs.table.refresh(true)">查询</a-button>
              <a-button style="margin-left: 8px" @click="() => queryParam = {}">重置</a-button>
            </a-col>
          </a-row>
        </a-form>
      </div>
    </x-card>
    <a-card :bordered="false">
      <s-table
        ref="table"
        :columns="columns"
        :data="loadData"
        :rowKey="(record) => record.id"
        :pagination="{
          pageSizeOptions: ['10', '20', '50', '100'],
          showSizeChanger: true,
          pageSize: 20,
          showTotal: (total) => `共 ${total} 条`
        }"
      >
        <template slot="operator">
          <a-button type="primary" icon="plus" @click="handleAdd">新增策略</a-button>
        </template>
        <span slot="isEnabled" slot-scope="text">
          <a-tag :color="text ? 'green' : 'default'">{{ text ? '启用' : '停用' }}</a-tag>
        </span>
        <span slot="action" slot-scope="text, record">
          <a @click="handleEdit(record)">编辑</a>
          <a-divider type="vertical" />
          <a-popconfirm title="确认删除？" @confirm="() => handleDelete(record)">
            <a>删除</a>
          </a-popconfirm>
        </span>
      </s-table>

      <a-modal
        :title="modalTitle"
        :width="720"
        :visible="modalVisible"
        :confirmLoading="modalLoading"
        @ok="submitModal"
        @cancel="closeModal"
      >
        <a-form :form="form" layout="vertical">
          <a-form-item v-show="!isAdd" label="Id">
            <a-input v-decorator="['id']" disabled />
          </a-form-item>
          <a-form-item label="策略编码" :extra="isAdd ? '新增时自动生成唯一编码，可点击右侧图标重新生成；编辑时可修改' : undefined">
            <a-input
              v-decorator="['policyCode', { rules: [{ required: true, message: '必填' }] }]"
              :read-only="isAdd"
              :placeholder="isAdd ? '系统自动生成' : '唯一，如 COMMON_NEAREST'"
            >
              <a-icon
                v-if="isAdd"
                slot="addonAfter"
                type="reload"
                title="重新生成编码"
                style="cursor: pointer"
                @click="regeneratePolicyCode"
              />
            </a-input>
          </a-form-item>
          <a-form-item label="显示名称">
            <a-input v-decorator="['policyName']" />
          </a-form-item>
          <a-row :gutter="16">
            <a-col :span="12">
              <a-form-item label="优先级（越小越先匹配）">
                <a-input-number v-decorator="['priority', { initialValue: 100 }]" :min="0" style="width: 100%" />
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item label="启用">
                <a-switch v-decorator="['isEnabled', { valuePropName: 'checked', initialValue: true }]" />
              </a-form-item>
            </a-col>
          </a-row>

          <a-divider orientation="left">匹配条件</a-divider>
          <a-form-item>
            <a-checkbox :checked="ruleBuilder.matchAll" @change="onMatchAllChange">
              全部命中（matchAll，勾选后忽略下列条件）
            </a-checkbox>
            <div v-show="!ruleBuilder.matchAll" class="policy-rule-sub">
              <a-checkbox v-model="ruleBuilder.commonMaterial">
                仅常用物料（isCommonMaterial）
              </a-checkbox>
              <div class="policy-tier-row">
                <span class="policy-tier-label">物料 ABC 等级（可选）：</span>
                <a-select
                  v-model="ruleBuilder.tier"
                  allow-clear
                  placeholder="不限制"
                  style="width: 140px"
                  :disabled="ruleBuilder.matchAll"
                >
                  <a-select-option value="A">A</a-select-option>
                  <a-select-option value="B">B</a-select-option>
                  <a-select-option value="C">C</a-select-option>
                </a-select>
              </div>
            </div>
          </a-form-item>

          <a-divider orientation="left">评分权重</a-divider>
          <a-row :gutter="16">
            <a-col :span="12">
              <a-form-item label="层 (levelWeight)">
                <a-input-number v-model="ruleBuilder.levelWeight" :min="0" :max="1" :step="0.05" style="width: 100%" />
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item label="列 (columnWeight)">
                <a-input-number v-model="ruleBuilder.columnWeight" :min="0" :max="1" :step="0.05" style="width: 100%" />
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item label="货叉伸位 (forkWeight)">
                <a-input-number v-model="ruleBuilder.forkWeight" :min="0" :max="1" :step="0.05" style="width: 100%" />
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item label="平面距离 (mapDistanceWeight)">
                <a-input-number v-model="ruleBuilder.mapDistanceWeight" :min="0" :max="1" :step="0.05" style="width: 100%" />
              </a-form-item>
            </a-col>
          </a-row>
          <a-row :gutter="16">
            <a-col :span="12">
              <a-form-item label="距离原点 X（毫米，可选）">
                <a-input-number v-model="ruleBuilder.originMapX" :step="1" style="width: 100%" placeholder="与 mapDistanceWeight 联用" />
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item label="距离原点 Y（毫米，可选）">
                <a-input-number v-model="ruleBuilder.originMapY" :step="1" style="width: 100%" />
              </a-form-item>
            </a-col>
          </a-row>

          <a-divider orientation="left">生成的 JSON（只读）</a-divider>
          <a-form-item label="条件 JSON">
            <a-textarea :value="displayConditionsJson" :rows="4" read-only class="policy-json-preview" />
          </a-form-item>
          <a-form-item label="评分权重 JSON">
            <a-textarea :value="displayScoreJson" :rows="5" read-only class="policy-json-preview" />
          </a-form-item>

          <a-form-item label="说明">
            <a-textarea v-decorator="['description']" :rows="2" />
          </a-form-item>
        </a-form>
      </a-modal>
    </a-card>
  </div>
</template>

<script>
import { STable, XCard } from '@/components'
import {
  wcsInboundAllocationPolicyPage,
  wcsInboundAllocationPolicyAdd,
  wcsInboundAllocationPolicyEdit,
  wcsInboundAllocationPolicyDelete
} from '@/api/modular/wcs/WcsInboundAllocationPolicy'

/** 入库分配策略编码：大写+数字+下划线，长度远小于库表 64 上限 */
function buildAutoPolicyCode () {
  const ts = Date.now().toString(36).toUpperCase()
  const rnd = Math.random().toString(36).substring(2, 8).toUpperCase()
  return `IAP_${ts}_${rnd}`
}

function defaultRuleBuilder () {
  return {
    matchAll: false,
    commonMaterial: false,
    tier: undefined,
    levelWeight: 0.4,
    columnWeight: 0.3,
    forkWeight: 0.1,
    mapDistanceWeight: 0.2,
    originMapX: undefined,
    originMapY: undefined
  }
}

export default {
  components: { STable, XCard },
  data () {
    return {
      queryParam: {},
      modalVisible: false,
      modalLoading: false,
      isAdd: true,
      modalTitle: '',
      form: this.$form.createForm(this),
      ruleBuilder: defaultRuleBuilder(),
      columns: [
        { title: '策略编码', dataIndex: 'policyCode', width: 140 },
        { title: '名称', dataIndex: 'policyName', ellipsis: true },
        { title: '优先级', dataIndex: 'priority', width: 88 },
        { title: '启用', dataIndex: 'isEnabled', width: 88, scopedSlots: { customRender: 'isEnabled' } },
        { title: '条件 JSON', dataIndex: 'conditionsJson', ellipsis: true },
        { title: '评分 JSON', dataIndex: 'scoreJson', ellipsis: true },
        { title: '操作', width: 140, dataIndex: 'action', scopedSlots: { customRender: 'action' } }
      ],
      loadData: (parameter) => {
        return wcsInboundAllocationPolicyPage(Object.assign(parameter, this.queryParam)).then((res) => res.data)
      }
    }
  },
  computed: {
    displayConditionsJson () {
      const o = this.buildConditionObject()
      return Object.keys(o).length === 0 ? '{}' : JSON.stringify(o, null, 2)
    },
    displayScoreJson () {
      return JSON.stringify(this.buildScoreObject(), null, 2)
    }
  },
  methods: {
    onMatchAllChange (e) {
      const checked = e.target.checked
      this.ruleBuilder.matchAll = checked
      if (checked) {
        this.ruleBuilder.commonMaterial = false
        this.ruleBuilder.tier = undefined
      }
    },
    buildConditionObject () {
      const o = {}
      if (this.ruleBuilder.matchAll) {
        o.matchAll = true
        return o
      }
      if (this.ruleBuilder.commonMaterial) {
        o.isCommonMaterial = true
      }
      if (this.ruleBuilder.tier) {
        o.commonalityTier = this.ruleBuilder.tier
      }
      return o
    },
    safeNum (v, fallback) {
      const n = Number(v)
      return Number.isFinite(n) ? n : fallback
    },
    buildScoreObject () {
      const rb = this.ruleBuilder
      const o = {
        levelWeight: this.safeNum(rb.levelWeight, 0.4),
        columnWeight: this.safeNum(rb.columnWeight, 0.3),
        forkWeight: this.safeNum(rb.forkWeight, 0.1),
        mapDistanceWeight: this.safeNum(rb.mapDistanceWeight, 0.2)
      }
      const ox = Number(rb.originMapX)
      const oy = Number(rb.originMapY)
      if (rb.originMapX != null && rb.originMapX !== '' && Number.isFinite(ox)) {
        o.originMapX = ox
      }
      if (rb.originMapY != null && rb.originMapY !== '' && Number.isFinite(oy)) {
        o.originMapY = oy
      }
      return o
    },
    validateRuleBuilder () {
      if (this.ruleBuilder.matchAll) {
        return true
      }
      const hasTier = !!this.ruleBuilder.tier
      if (!this.ruleBuilder.commonMaterial && !hasTier) {
        this.$message.error('请设置匹配条件：勾选「仅常用物料」或选择 ABC 等级，或勾选「全部命中」')
        return false
      }
      return true
    },
    applyConditionsFromJson (str) {
      this.ruleBuilder.matchAll = false
      this.ruleBuilder.commonMaterial = false
      this.ruleBuilder.tier = undefined
      if (!str || !String(str).trim()) {
        return
      }
      try {
        const o = JSON.parse(str)
        if (o.matchAll === true) {
          this.ruleBuilder.matchAll = true
          return
        }
        if (o.isCommonMaterial === true) {
          this.ruleBuilder.commonMaterial = true
        }
        const t = o.commonalityTier
        if (t != null && String(t).trim() !== '') {
          const u = String(t).trim().toUpperCase()
          if (['A', 'B', 'C'].includes(u)) {
            this.ruleBuilder.tier = u
          }
        }
      } catch (e) {
        this.$message.warning('原条件 JSON 无法解析，已重置为默认表单')
      }
    },
    applyScoreFromJson (str) {
      const d = defaultRuleBuilder()
      this.ruleBuilder.levelWeight = d.levelWeight
      this.ruleBuilder.columnWeight = d.columnWeight
      this.ruleBuilder.forkWeight = d.forkWeight
      this.ruleBuilder.mapDistanceWeight = d.mapDistanceWeight
      this.ruleBuilder.originMapX = undefined
      this.ruleBuilder.originMapY = undefined
      if (!str || !String(str).trim()) {
        return
      }
      try {
        const o = JSON.parse(str)
        if (o.levelWeight != null) this.ruleBuilder.levelWeight = Number(o.levelWeight)
        if (o.columnWeight != null) this.ruleBuilder.columnWeight = Number(o.columnWeight)
        if (o.forkWeight != null) this.ruleBuilder.forkWeight = Number(o.forkWeight)
        if (o.mapDistanceWeight != null) this.ruleBuilder.mapDistanceWeight = Number(o.mapDistanceWeight)
        if (o.originMapX != null) this.ruleBuilder.originMapX = Number(o.originMapX)
        if (o.originMapY != null) this.ruleBuilder.originMapY = Number(o.originMapY)
      } catch (e) {
        this.$message.warning('原评分 JSON 无法解析，已使用默认权重')
      }
    },
    regeneratePolicyCode () {
      if (!this.isAdd) return
      this.form.setFieldsValue({ policyCode: buildAutoPolicyCode() })
    },
    handleAdd () {
      this.isAdd = true
      this.modalTitle = '新增入库分配策略'
      this.modalVisible = true
      this.ruleBuilder = defaultRuleBuilder()
      this.ruleBuilder.commonMaterial = true
      this.$nextTick(() => {
        this.form.resetFields()
        this.form.setFieldsValue({
          policyCode: buildAutoPolicyCode(),
          priority: 100,
          isEnabled: true
        })
      })
    },
    handleEdit (record) {
      this.isAdd = false
      this.modalTitle = '编辑入库分配策略'
      this.modalVisible = true
      this.applyConditionsFromJson(record.conditionsJson)
      this.applyScoreFromJson(record.scoreJson)
      this.$nextTick(() => {
        this.form.setFieldsValue({
          id: record.id,
          policyCode: record.policyCode,
          policyName: record.policyName,
          priority: record.priority,
          isEnabled: record.isEnabled,
          description: record.description
        })
      })
    },
    closeModal () {
      this.modalVisible = false
    },
    submitModal () {
      this.modalLoading = true
      this.form.validateFields((err, values) => {
        if (err) {
          this.modalLoading = false
          return
        }
        if (!this.validateRuleBuilder()) {
          this.modalLoading = false
          return
        }
        const condObj = this.buildConditionObject()
        const payload = {
          ...values,
          conditionsJson: JSON.stringify(condObj),
          scoreJson: JSON.stringify(this.buildScoreObject())
        }
        const api = this.isAdd ? wcsInboundAllocationPolicyAdd : wcsInboundAllocationPolicyEdit
        api(payload).then((res) => {
          if (res.success) {
            this.$message.success(this.isAdd ? '添加成功' : '更新成功')
            this.modalVisible = false
            this.$refs.table.refresh()
          } else {
            this.$message.error(res.message || '失败')
          }
        }).catch((e) => {
          this.$message.error(e.message || '请求失败')
        }).finally(() => {
          this.modalLoading = false
        })
      })
    },
    handleDelete (record) {
      wcsInboundAllocationPolicyDelete([{ id: record.id }]).then((res) => {
        if (res.success) {
          this.$message.success('已删除')
          this.$refs.table.refresh()
        } else {
          this.$message.error(res.message || '删除失败')
        }
      }).catch((e) => {
        this.$message.error(e.message || '删除失败')
      })
    }
  }
}
</script>

<style scoped>
.policy-rule-sub {
  margin-top: 8px;
  padding-left: 0;
}
.policy-tier-row {
  margin-top: 10px;
}
.policy-tier-label {
  margin-right: 8px;
}
.policy-json-preview {
  font-family: Consolas, 'Courier New', monospace;
  font-size: 12px;
  background: #fafafa;
  color: rgba(0, 0, 0, 0.65);
}
</style>
