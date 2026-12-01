# ComfyUI workflow contract

Place an exported ComfyUI API-format workflow JSON in this folder.

The asset pipeline edits four known nodes:

- prompt node text field
- seed node integer field
- optional width node
- optional height node

Example:

```powershell
python tools\asset_pipeline.py "a blue potion, pixel-art icon, transparent background" `
  --workflow workflows\your_api_workflow.json `
  --prompt-node 6 `
  --seed-node 3 `
  --width-node 5 `
  --height-node 5 `
  --size 32x32 `
  --nearest
```

Keep the workflow and its model-license information next to this project. The pipeline appends
prompts, seeds, QA results, and selected output records to `assets/gen/`.
