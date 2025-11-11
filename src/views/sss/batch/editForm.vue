<template>
  <a-modal
    title="波次编辑"
    :width="600" 
    :visible="visible"
    :confirmLoading="confirmLoading"
    @ok="handleSubmit"
    @cancel="handleCancel"
  >
    <a-spin :spinning="confirmLoading">
      <a-form :form="form">
        <!-- 隐藏的ID字段 -->
        <a-form-item style="display: none;">
          <a-input v-decorator="['id']" />
        </a-form-item>

        <!-- 一行两列布局 -->
        <a-row :gutter="16">
          <!-- 第一列 -->
          <a-col :span="24">
            <a-form-item
              label="点位名称"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-select 
                v-decorator="['priority', {
                  rules: [{required: true, message: '请选择波次优先级!'}]
                }]"  allow-clear placeholder="请选择波次优先级">
                <a-select-option v-for="item in priorityList" :key="item.code" :value="item.code">
                  {{ item.value }}
                </a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>
      </a-form>
    </a-spin>
  </a-modal>
</template>

<script>
import { sssBatchEdit } from '@/api/modular/sss/batchManage'
import { sysDictTypeDropDown } from '@/api/modular/system/dictManage'

export default {
  data () {
    return {
      priorityList: [], // 波次优先级
      labelCol: {
        xs: { span: 24 },
        sm: { span: 6 }
      },
      wrapperCol: {
        xs: { span: 24 },
        sm: { span: 16 }
      },
      visible: false,
      confirmLoading: false,
      form: this.$form.createForm(this)
    }
  },
   created() {
    this.sysDictTypeDropDown()
  },
  methods: {
    // 初始化编辑表单
    edit (record) {
      this.visible = true
      // 延迟设置表单值，确保模态框渲染完成
      setTimeout(() => {
        this.form.setFieldsValue({
          id: record.id,
          priority: record.priority || '',
        })
      }, 100)
    },

    /**
     * 获取字典数据
     */
    sysDictTypeDropDown () {
      sysDictTypeDropDown({ code: 'sss_batch_priority' }).then((res) => {
        this.priorityList = res.data
      })
    },

    // 提交表单
    handleSubmit () {
      this.confirmLoading = true
      this.form.validateFields((errors, values) => {
        if (!errors) {
          sssBatchEdit(values).then((res) => {
            if (res.success) {
              this.$message.success('编辑成功')
              this.visible = false
              this.$emit('ok')
              this.form.resetFields()
            } else {
              this.$message.error('编辑失败：' + res.message)
            }
          }).catch((err) => {
            this.$message.error('操作失败：' + err.message)
          }).finally(() => {
            this.confirmLoading = false
          })
        } else {
          this.confirmLoading = false
        }
      })
    },

    // 取消编辑
    handleCancel () {
      this.form.resetFields()
      this.visible = false
    }
  }
}
</script>