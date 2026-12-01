package dev.mosberg.goofy_gadgets.content;

/** Loader-neutral registration contract for the template's sample content. */
public interface IContentRegistrar {
    void registerBlock(String name);

    void registerBlockItem(String name);

    void registerSword(String name);

    void registerItem(String name);
}
