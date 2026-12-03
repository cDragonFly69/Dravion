import { defineFixture } from '../../../../component-fixtures/component-fixture'
import { DEFAULT_CHILD_WORKTREE_AUTO_MERGE_RULE } from '../../../../../../shared/workspace/review/child-worktree-merge-types'
import { ChildWorktreeMergeBannerView } from './ChildWorktreeMergeBanner'

const noop = (): void => {}

export const readyToMerge = defineFixture({
  width: 360,
  render: () => (
    <div className="bg-background">
      <ChildWorktreeMergeBannerView
        parentName="feat-sidebar-folders"
        parentBranch="feat/sidebar-folders"
        workspaceStatus="in-review"
        preflight={{
          ok: true,
          childBranch: 'feat/alt-layout',
          parentBranch: 'feat/sidebar-folders',
          childHead: '1111aaaa',
          parentHead: '2222bbbb',
          commitsAhead: 2,
          childDirty: false,
          parentDirty: false,
          conflictInProgress: false,
          blockedReasons: []
        }}
        strategy="merge"
        merging={false}
        inspecting={false}
        autoMergeRule={DEFAULT_CHILD_WORKTREE_AUTO_MERGE_RULE}
        blockedReasons={[]}
        lastError={null}
        onChangeStrategy={noop}
        onRefreshPreflight={noop}
        onMerge={noop}
        onUpdateAutoMergeRule={noop}
      />
    </div>
  )
})

export const autoMergeBlocked = defineFixture({
  width: 360,
  render: () => (
    <div className="bg-background">
      <ChildWorktreeMergeBannerView
        parentName="feat-sidebar-folders"
        parentBranch="feat/sidebar-folders"
        workspaceStatus="in-review"
        preflight={{
          ok: false,
          childBranch: 'feat/alt-layout',
          parentBranch: 'feat/sidebar-folders',
          childHead: '1111aaaa',
          parentHead: '2222bbbb',
          commitsAhead: 1,
          childDirty: false,
          parentDirty: true,
          conflictInProgress: false,
          blockedReasons: ['parent-dirty']
        }}
        strategy="squash"
        merging={false}
        inspecting={false}
        autoMergeRule={{ ...DEFAULT_CHILD_WORKTREE_AUTO_MERGE_RULE, enabled: true }}
        blockedReasons={['parent-dirty', 'verification-missing']}
        lastError={null}
        onChangeStrategy={noop}
        onRefreshPreflight={noop}
        onMerge={noop}
        onUpdateAutoMergeRule={noop}
      />
    </div>
  )
})
