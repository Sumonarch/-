<template>
  <a-modal title="线路优先级设置" :width="1300" :visible="visible" :confirmLoading="confirmLoading"
    @ok="handleSubmit"
    @cancel="handleCancel">
    <a-spin :spinning="confirmLoading">
        <a-table 
          bordered  
          :columns="columns" 
          :data-source="tableData" 
          :pagination=false       
          :rowKey="record => record.id" :row-selection="{ 
            selectedRowKeys: selectedRowKeys, 
            selectedRows: selectedRows,
            onChange: onSelectChange,
            // 新增：控制每行是否可勾选
            getCheckboxProps: (record) => ({
              disabled: record.status === 1, // 状态等于1时禁用选择
              // 可选：添加禁用提示
              title: record.status === 1 ? '已生成波次' : ''
            })
          }" 
          :loading="loading"   
          :scroll="{ y: '600px' }"
         >
          <template
            slot="routePriority" slot-scope="text, record"
          >
            <a-select v-model="record.presetPriority" style="width: 100%" allow-clear placeholder="请选择优先级">
              <a-select-option v-for="item in routePriority" :key="item.code" :value="item.code">
                {{ item.value }}
              </a-select-option>
            </a-select>
          </template> 
          <span slot="status" slot-scope="text">
            <a-tag :color="statusColor(text)">{{ statusFilter(text) }}</a-tag>
          </span>
        </a-table>
    </a-spin>
  </a-modal>
</template>

<script>
  import { sssOrderStagingList, sssOrderStagingCreateBatch } from '@/api/modular/sss/orderStagingManage'
  import { sysDictTypeDropDown } from '@/api/modular/system/dictManage'

  export default {
    data() {
      return {
        visible: false,
        confirmLoading: false,
        loading: false,
        tableData: [],
        selectedRowKeys: [],
        selectedRows: [],
        routePriority: [],
        status: [],

        // 主表列定义
        columns: [
          {
            title: '线路号',
            dataIndex: 'routeLine',
            width: 90,
          },
          {
            title: '线路名称',
            dataIndex: 'routeName',
          },
          {
            title: '包含订单数量',
            dataIndex: 'orderCount',
            width: 90,
          },
          {
            title: '线路优先级',
            dataIndex: 'presetPriority',
            width: 250,
            scopedSlots: { customRender: 'routePriority' }
          },
          {
            title: '状态',
            dataIndex: 'status',
            width: 100,
            scopedSlots: { customRender: 'status' }
          },
          {
            title: '生成时间',
            width: 160,
            dataIndex: 'stagingTime',
          },
        ],
      }
    },
    methods: {
      // 打开模态框
      show() {
        this.visible = true
        this.sysDictTypeDropDown()
        this.loadTableData()
      },

      /**
       * 获取字典数据
       */
      sysDictTypeDropDown() {
        sysDictTypeDropDown({ code: 'order_staging_status' }).then((res) => {
          this.status = res.data
        })
        sysDictTypeDropDown({ code: 'sss_batch_priority' }).then((res) => {
          this.routePriority = res.data.map(item => ({
            ...item,
            code: Number(item.code)   
          }))
        })
      },

      // 统一加载数据
      async loadTableData() {
        this.loading = true
        try {
          const res = await sssOrderStagingList()
          this.tableData = res.data
        } catch (err) {
          this.$message.error('加载数据失败：' + err.message)
        } finally {
          this.loading = false
        }
      },

      // 提交表单
      handleSubmit () {
        this.confirmLoading = true
        var data = this.selectedRows;
        sssOrderStagingCreateBatch(data).then((res) => {
          if (res.success) {
            this.$message.success('生成波次成功')
            this.visible = false
            this.$emit('ok')
            this.form.resetFields()
          } else {
            this.$message.error('生成波次失败：' + res.message)
          }
        }).catch((err) => {
          this.$message.error('操作失败：' + err.message)
        }).finally(() => {
          this.confirmLoading = false
        })
      },

      /**
       * 状态转换
       */
      statusFilter(value) {
        const values = this.status.filter(item => item.code == value)
        if (values.length > 0) {
          return values[0].value
        }
      },
      statusColor(value) {
        const values = this.status.filter(item => item.code == value)
        if (values.length > 0) {
          return values[0].color
        }
      },

      // 导入成功
      handleOk() {
        this.visible = false
        this.$emit('ok')
      },

      // 取消
      handleCancel() {
        this.visible = false
      },

      onSelectChange(selectedRowKeys, selectedRows) {
        this.selectedRowKeys = selectedRowKeys
        this.selectedRows = selectedRows
      },
    }
  }
</script>

<style scoped>
  .import-container {
    padding: 10px;
  }

  .upload-section {
    text-align: center;
  }

  .success-result,
  .error-result {
    text-align: center;
  }

  .result-section ul {
    text-align: left;
    margin: 0;
    padding-left: 20px;
  }
</style>