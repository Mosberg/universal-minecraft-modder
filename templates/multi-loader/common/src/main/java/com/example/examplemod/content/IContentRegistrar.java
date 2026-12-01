package com.example.examplemod.content;

/** Loader-neutral registration contract for the template's sample content. */
public interface IContentRegistrar {
    void registerBlock(String name);

    void registerBlockItem(String name);

    void registerSword(String name);
}
