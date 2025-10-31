<template>
  <div>
    <x-card v-if="hasPerm('sssbatch:page')">
      <div slot="content" class="table-page-search-wrapper">
        <a-form layout="inline">
          <a-row :gutter="48">
            <a-col :md="8" :sm="24">
              <a-form-item label="波次状态">
                <a-select v-model="queryParam.status" allow-clear placeholder="请选择波次状态">
                  <a-select-option v-for="item in batchStatus" :key="item.code" :value="item.code">
                    {{ item.value }}
                  </a-select-option>
                </a-select>
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="波次号">
                <a-input v-model="queryParam.code" allow-clear placeholder="请输入波次号" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="波次创建时间">
                <a-range-picker v-model="dateRange" @change="onDateChange" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-button type="primary" @click="handleOk()">查询</a-button>
              <a-button style="margin-left: 8px" @click="resetQuery()">重置</a-button>
            </a-col>
          </a-row>
        </a-form>
      </div>
    </x-card>
    <a-card :bordered="false">
      <s-table ref="table" :columns="columns" :data="loadData" :alert="options.alert" :rowKey="(record) => record.id"
        :rowSelection="options.rowSelection">
        <template slot="operator" v-if="hasPerm('sssbatch:import')">
          <!-- <a-button @click="handleExportSelected" icon="download" type="primary" style="margin-left: 10px"
            :disabled="selectedRowKeys.length === 0">
            导出波次总拣单
          </a-button> -->
          <a-button style="margin-left: 10px" type="danger" :disabled="selectedRowKeys.length < 1"
            v-if="hasPerm('sssbatch:delete')" @click="batchDelete">
            <a-icon type="delete" />批量删除
          </a-button>
        </template>
        <span slot="action" slot-scope="text, record">
          <a v-if="hasPerm('sssbatch:view')" @click="$refs.detailForm.show(record.id)">详情</a>
          <a-divider type="vertical" v-if="hasPerm('sssbatch:edit') & hasPerm('sssbatch:delete')" />
          <a v-if="hasPerm('sssbatch:edit')" @click="$refs.editForm.edit(record)">编辑</a>
          <a-divider type="vertical" v-if="hasPerm('sssbatch:edit') & hasPerm('sssbatch:delete')" />
          <a-popconfirm v-if="hasPerm('sssbatch:delete')" placement="topRight" title="确认删除？"
            @confirm="() => singleDelete(record)">
            <a>删除</a>
          </a-popconfirm>
        </span>

        <span slot="batchStatus" slot-scope="text">
          <a-tag :color="batchStatusColor(text)">{{ batchStatusFilter(text) }}</a-tag>
        </span>
        <span slot="batchPriority" slot-scope="text">
          <a-tag :color="batchPriorityColor(text)">{{ batchPriorityFilter(text) }}</a-tag>
        </span>

      </s-table>
      <edit-form ref="editForm" @ok="handleOk" />
      <detail-form ref="detailForm" />
    </a-card>
  </div>
</template>

<script>
import { STable, XCard} from '@/components'
import { sssBatchPage, sssBatchDelete } from '@/api/modular/sss/batchManage'
import { sysDictTypeDropDown } from '@/api/modular/system/dictManage'
import detailForm from './detailForm'
import editForm from './editForm'
import moment from 'moment'; // 导入 moment

export default {
  components: {
    XCard,
    STable,
    editForm,
    detailForm,
  },

  data() {
    return {
      batchStatus: [], // 订单状态
      batchPriority: [], // 优先级
      dateRange: [], // 时间范围
      queryParam: {},
      loading: false,
      
      // 主表列定义
      columns: [
        {
          title: '波次号',
          dataIndex: 'batchCode',
        },
        {
          title: '优先级',
          dataIndex: 'priority',
          scopedSlots: { customRender: 'batchPriority' }
        },
        {
          title: '波次状态',
          dataIndex: 'batchStatus',
          scopedSlots: { customRender: 'batchStatus' }
        },
        {
          title: '创建时间',
          dataIndex: 'createdTime',
        },
        {
          title: '完成时间',
          dataIndex: 'completeTime',
        },
        {
          title: '操作',
          key: 'action',
          width: 180,
          scopedSlots: { customRender: 'action' }
        }
      ],
      // 加载数据方法 必须为 Promise 对象
      loadData: parameter => {
        return sssBatchPage(Object.assign(parameter, this.queryParam)).then((res) => {
          return res.data
        })
      },
      selectedRowKeys: [],
      selectedRows: [],
      options: {
        alert: { show: true, clear: () => { this.selectedRowKeys = [] } },
        rowSelection: {
          selectedRowKeys: this.selectedRowKeys,
          onChange: this.onSelectChange
        }
      }
    }
  },

  created() {
    this.sysDictTypeDropDown()
    this.initDateRange()
  },

  methods: {
    //初始化日期
    initDateRange() {
      // 初始化默认日期：当前日期 00:00:00 至 23:59:59（使用 moment 对象）
      const today = moment(); // 获取当前日期的 moment 对象
      const start = today.clone().startOf('day'); // 当天 00:00:00
      const end = today.clone().endOf('day'); // 当天 23:59:59
      // 给 range-picker 绑定 moment 对象数组（核心修复）
      this.dateRange = [start, end];
      // 设置查询参数（格式化为字符串，保持与后端一致）
      this.queryParam.CreatedTime = start.format('YYYY-MM-DD HH:mm:ss');
      this.queryParam.CompletedTime = end.format('YYYY-MM-DD HH:mm:ss');
    },
    /**
     * 日期范围变更
     */
    onDateChange(date, dateString) {
      this.queryParam.CreatedTime = dateString[0] ? dateString[0] + ' 00:00:00' : null
      this.queryParam.CompletedTime = dateString[1] ? dateString[1] + ' 23:59:59' : null
    },

    /**
     * 获取字典数据
     */
    sysDictTypeDropDown () {
      sysDictTypeDropDown({ code: 'sss_batch_status' }).then((res) => {
        this.batchStatus = res.data
      })
      sysDictTypeDropDown({ code: 'sss_batch_priority' }).then((res) => {
        this.batchPriority = res.data
      })
    },
    batchStatusFilter(value) {
      const values = this.batchStatus.filter(item => item.code == value)
      if (values.length > 0) {
        return values[0].value
      }
    },
    batchStatusColor(value){
      const values = this.batchStatus.filter(item => item.code == value)
      if (values.length > 0) {
        return values[0].color
      }
    },
    batchPriorityFilter(value) {
      const values = this.batchPriority.filter(item => item.code == value)
      if (values.length > 0) {
        return values[0].value
      }
    },
    batchPriorityColor(value){
      const values = this.batchPriority.filter(item => item.code == value)
      if (values.length > 0) {
        return values[0].color
      }
    },

    /**
     * 导出
     */
    // async handleExportSelected() {
    //   this.$message.warning('正在努力开发中~~~')
    //   // if (this.selectedRowKeys.length === 0) {
    //   //   this.$message.warning('请先选择要导出的数据')
    //   //   return
    //   // }
    //   // this.loading = true
    //   // try {
    //   //   const paramIds = this.selectedRowKeys.map(d => ({ id: d }))
    //   //   const response = await sssBatchExportSelected(paramIds)
    //   //   this.downloadFile(response, `选中订单数据_${new Date().toLocaleString('zh-CN').replace(/[^\d]/g, '')}.xlsx`)
    //   // } catch (error) {
    //   //   this.$message.error('导出失败：' + error.message)
    //   // } finally {
    //   //   this.loading = false
    //   // }
    // },

    /**
     * 下载文件通用方法
     */
    downloadFile(response, fileName) {
      const blob = new Blob([response.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = fileName
      link.click()
      URL.revokeObjectURL(url)
      this.$message.success('导出成功')
    },

    /**
     * 单个删除
     */
    singleDelete(record) {
      const param = [{ 'id': record.id }]
      this.sssBatchDelete(param)
    },

    /**
     * 批量删除
     */
    batchDelete() {
      const paramIds = this.selectedRowKeys.map((d) => ({ 'id': d }))
      this.sssBatchDelete(paramIds)
    },

    /**
     * 删除
     */
    sssBatchDelete(param) {
      this.loading = true
      sssBatchDelete(param).then((res) => {
        if (res.success) {
          this.$message.success('删除成功')
          this.selectedRowKeys = []
          this.loadTableData()
        } else {
          this.$message.error('删除失败：' + res.message)
        }
      }).catch((err) => {
        this.$message.error('删除错误：' + err.message)
      }).finally(() => {
        this.loading = false
      })
    },

    handleOk () {
      this.$refs.table.refresh()
    },
    resetQuery () {
      this.queryParam = {}
      this.dateRange = []
      this.selectedRowKeys = []
      this.initDateRange()
      this.$refs.table.refresh()
    },
    onSelectChange(selectedRowKeys, selectedRows) {
      this.selectedRowKeys = selectedRowKeys
      this.selectedRows = selectedRows
    }
  }
}
</script>

<style lang="less">
  .table-page-search-wrapper {
    margin-bottom: 16px;
  }
  
  .table-operation {
    margin-right: 8px;
  }
</style>