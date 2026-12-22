import { showToast } from '@nutui/nutui';
import '@nutui/nutui/dist/packages/toast/style/css';

export function showAll(tag, msg) {
  console.log('Fail at ' + tag, msg)
}

export function alertFail(tag, msg) {
  console.log(tag, msg)
  showToast.fail(msg, {
    title: tag
  })
}

export function alertSuccess(tag, msg) {
  console.log('Success at ' + tag, msg)
  showToast.success(msg, {
    title: tag
  })
}

export function showSuccess(tag, msg) {
  console.log('Success at ' + tag, msg)
}
